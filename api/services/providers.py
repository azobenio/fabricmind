"""
FabricMind — LLM Provider Abstraction Layer.
Inspired by Claw Code provider pattern.
Supports multiple LLM providers with automatic fallback.
"""

import os
import json
import logging
from abc import ABC, abstractmethod
from collections.abc import AsyncGenerator
from dataclasses import dataclass, field
from enum import Enum

from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger("fabricmind.providers")


class ProviderStatus(Enum):
    AVAILABLE = "available"
    DEGRADED = "degraded"
    UNAVAILABLE = "unavailable"


@dataclass
class ProviderConfig:
    """Configuration for an LLM provider."""
    name: str
    model: str
    api_key: str = ""
    temperature: float = 0.1
    max_tokens: int = 1500
    priority: int = 0  # Higher = preferred
    enabled: bool = True


@dataclass
class ProviderMetrics:
    """Track provider performance."""
    total_calls: int = 0
    total_errors: int = 0
    total_tokens_used: int = 0
    avg_latency_ms: float = 0.0
    last_error: str = ""


class LLMProvider(ABC):
    """Abstract base class for LLM providers."""

    def __init__(self, config: ProviderConfig):
        self.config = config
        self.metrics = ProviderMetrics()
        self.status = ProviderStatus.AVAILABLE

    @property
    def name(self) -> str:
        return self.config.name

    @property
    def is_available(self) -> bool:
        return self.config.enabled and self.status != ProviderStatus.UNAVAILABLE

    @abstractmethod
    async def generate(
        self,
        messages: list[dict],
        temperature: float | None = None,
        max_tokens: int | None = None,
    ) -> str:
        """Generate a completion from messages."""
        ...

    @abstractmethod
    async def generate_stream(
        self,
        messages: list[dict],
        temperature: float | None = None,
        max_tokens: int | None = None,
    ) -> AsyncGenerator[str, None]:
        """Stream completion tokens."""
        ...

    def record_success(self, tokens_used: int = 0):
        self.metrics.total_calls += 1
        self.metrics.total_tokens_used += tokens_used
        if self.status == ProviderStatus.DEGRADED:
            self.status = ProviderStatus.AVAILABLE

    def record_error(self, error: str):
        self.metrics.total_calls += 1
        self.metrics.total_errors += 1
        self.metrics.last_error = error
        error_rate = self.metrics.total_errors / max(self.metrics.total_calls, 1)
        if error_rate > 0.5 and self.metrics.total_calls > 3:
            self.status = ProviderStatus.UNAVAILABLE
        elif error_rate > 0.2:
            self.status = ProviderStatus.DEGRADED


class OpenAIProvider(LLMProvider):
    """OpenAI GPT provider (GPT-4o, GPT-4o-mini, etc.)."""

    def __init__(self, config: ProviderConfig | None = None):
        if config is None:
            config = ProviderConfig(
                name="openai",
                model=os.environ.get("OPENAI_MODEL", "gpt-4o"),
                api_key=os.environ.get("OPENAI_API_KEY", ""),
                priority=5,  # Fallback — paid tier
            )
        super().__init__(config)

        from openai import AsyncOpenAI
        self._client = AsyncOpenAI(api_key=self.config.api_key)

    async def generate(self, messages, temperature=None, max_tokens=None) -> str:
        response = await self._client.chat.completions.create(
            model=self.config.model,
            messages=messages,
            temperature=temperature or self.config.temperature,
            max_tokens=max_tokens or self.config.max_tokens,
        )
        tokens = response.usage.total_tokens if response.usage else 0
        self.record_success(tokens)
        return response.choices[0].message.content or ""

    async def generate_stream(self, messages, temperature=None, max_tokens=None):
        stream = await self._client.chat.completions.create(
            model=self.config.model,
            messages=messages,
            temperature=temperature or self.config.temperature,
            max_tokens=max_tokens or self.config.max_tokens,
            stream=True,
        )
        async for chunk in stream:
            delta = chunk.choices[0].delta
            if delta.content:
                yield delta.content
        self.record_success()


class AnthropicProvider(LLMProvider):
    """Anthropic Claude provider."""

    def __init__(self, config: ProviderConfig | None = None):
        if config is None:
            config = ProviderConfig(
                name="anthropic",
                model=os.environ.get("ANTHROPIC_MODEL", "claude-sonnet-4-20250514"),
                api_key=os.environ.get("ANTHROPIC_API_KEY", ""),
                priority=3,  # Secondary fallback — limited free credits
            )
        super().__init__(config)
        self._client = None

    def _get_client(self):
        if self._client is None:
            try:
                from anthropic import AsyncAnthropic
                self._client = AsyncAnthropic(api_key=self.config.api_key)
            except ImportError:
                raise ImportError("pip install anthropic")
        return self._client

    async def generate(self, messages, temperature=None, max_tokens=None) -> str:
        client = self._get_client()

        # Anthropic uses system as separate param
        system_msg = ""
        chat_messages = []
        for msg in messages:
            if msg["role"] == "system":
                system_msg = msg["content"]
            else:
                chat_messages.append(msg)

        response = await client.messages.create(
            model=self.config.model,
            system=system_msg,
            messages=chat_messages,
            temperature=temperature or self.config.temperature,
            max_tokens=max_tokens or self.config.max_tokens,
        )
        tokens = response.usage.input_tokens + response.usage.output_tokens
        self.record_success(tokens)
        return response.content[0].text

    async def generate_stream(self, messages, temperature=None, max_tokens=None):
        client = self._get_client()

        system_msg = ""
        chat_messages = []
        for msg in messages:
            if msg["role"] == "system":
                system_msg = msg["content"]
            else:
                chat_messages.append(msg)

        async with client.messages.stream(
            model=self.config.model,
            system=system_msg,
            messages=chat_messages,
            temperature=temperature or self.config.temperature,
            max_tokens=max_tokens or self.config.max_tokens,
        ) as stream:
            async for text in stream.text_stream:
                yield text
        self.record_success()


class GoogleProvider(LLMProvider):
    """Google Gemini provider."""

    # Output tokens set aside for thinking, per level.
    THINKING_TOKEN_RESERVE = {"minimal": 512, "low": 2048, "medium": 8192, "high": 16384}
    # Level left to the model (medium on current Flash models).
    DEFAULT_THINKING_TOKEN_RESERVE = 8192

    def __init__(self, config: ProviderConfig | None = None):
        if config is None:
            config = ProviderConfig(
                name="google",
                model=os.environ.get("GOOGLE_MODEL", "gemini-3.6-flash"),
                api_key=os.environ.get("GOOGLE_API_KEY", ""),
                priority=10,  # Primary — free tier (15 RPM, 1M tokens/day)
            )
        super().__init__(config)
        self._client = None
        # Current Gemini Flash models think before answering (level "medium" by default),
        # which adds many seconds before the first word. Answers here are written from the
        # retrieved documentation, so the lowest level is enough. GOOGLE_THINKING_LEVEL
        # accepts minimal / low / medium / high, or "default" to leave it to the model.
        # A model that does not support the chosen level rejects the request (gemini-3.8-flash
        # has no "minimal"): set the variable together with GOOGLE_MODEL.
        level = os.environ.get("GOOGLE_THINKING_LEVEL", "minimal").strip().lower()
        self._thinking_level = "" if level in ("", "default") else level

    def _get_client(self):
        if self._client is None:
            try:
                from google import genai
                self._client = genai.Client(api_key=self.config.api_key)
            except ImportError:
                raise ImportError("pip install google-genai")
        return self._client

    def _build_config(self, system_msg: str, temperature, max_tokens):
        """Generation settings, with the thinking level and the room it needs."""
        from google.genai import types

        answer_tokens = max_tokens or self.config.max_tokens
        settings = {
            "system_instruction": system_msg,
            "temperature": temperature or self.config.temperature,
            # Thinking tokens are taken out of max_output_tokens: without a reserve on top
            # of the answer budget, the answer is cut short.
            "max_output_tokens": answer_tokens
            + self.THINKING_TOKEN_RESERVE.get(self._thinking_level, self.DEFAULT_THINKING_TOKEN_RESERVE),
        }
        if self._thinking_level:
            try:
                settings["thinking_config"] = types.ThinkingConfig(thinking_level=self._thinking_level)
            except Exception as e:  # google-genai too old to know thinking_level
                logger.warning(f"Gemini thinking level not applied ({e}); upgrade google-genai")
                self._thinking_level = ""
                settings["max_output_tokens"] = answer_tokens + self.DEFAULT_THINKING_TOKEN_RESERVE
        return types.GenerateContentConfig(**settings)

    async def generate(self, messages, temperature=None, max_tokens=None) -> str:
        client = self._get_client()

        # Convert messages to Gemini format
        system_msg = ""
        contents = []
        for msg in messages:
            if msg["role"] == "system":
                system_msg = msg["content"]
            elif msg["role"] == "user":
                contents.append({"role": "user", "parts": [{"text": msg["content"]}]})
            elif msg["role"] == "assistant":
                contents.append({"role": "model", "parts": [{"text": msg["content"]}]})

        config = self._build_config(system_msg, temperature, max_tokens)

        response = await client.aio.models.generate_content(
            model=self.config.model,
            contents=contents,
            config=config,
        )
        self.record_success()
        return response.text or ""

    async def generate_stream(self, messages, temperature=None, max_tokens=None):
        client = self._get_client()

        system_msg = ""
        contents = []
        for msg in messages:
            if msg["role"] == "system":
                system_msg = msg["content"]
            elif msg["role"] == "user":
                contents.append({"role": "user", "parts": [{"text": msg["content"]}]})
            elif msg["role"] == "assistant":
                contents.append({"role": "model", "parts": [{"text": msg["content"]}]})

        config = self._build_config(system_msg, temperature, max_tokens)

        async for chunk in await client.aio.models.generate_content_stream(
            model=self.config.model,
            contents=contents,
            config=config,
        ):
            if chunk.text:
                yield chunk.text
        self.record_success()


class ProviderRouter:
    """
    Routes requests to available LLM providers with automatic fallback.
    Inspired by Claw Code's provider abstraction pattern.
    """

    def __init__(self):
        self.providers: list[LLMProvider] = []
        self._initialize_providers()

    def _initialize_providers(self):
        """Auto-detect available providers from environment variables."""
        # OpenAI (primary)
        if os.environ.get("OPENAI_API_KEY"):
            try:
                self.providers.append(OpenAIProvider())
                logger.info("OpenAI provider initialized")
            except Exception as e:
                logger.warning(f"OpenAI init failed: {e}")

        # Anthropic (fallback)
        if os.environ.get("ANTHROPIC_API_KEY"):
            try:
                self.providers.append(AnthropicProvider())
                logger.info("Anthropic provider initialized")
            except Exception as e:
                logger.warning(f"Anthropic init failed: {e}")

        # Google (fallback)
        if os.environ.get("GOOGLE_API_KEY"):
            try:
                self.providers.append(GoogleProvider())
                logger.info("Google provider initialized")
            except Exception as e:
                logger.warning(f"Google init failed: {e}")

        # Sort by priority (highest first)
        self.providers.sort(key=lambda p: p.config.priority, reverse=True)

        if not self.providers:
            logger.error("No LLM providers configured! Set OPENAI_API_KEY, ANTHROPIC_API_KEY, or GOOGLE_API_KEY")

    def get_available_providers(self) -> list[LLMProvider]:
        """Get list of currently available providers."""
        return [p for p in self.providers if p.is_available]

    def _ordered_providers(self, preferred: str | None = None) -> list[LLMProvider]:
        """Get providers ordered with preferred first, then fallbacks."""
        available = self.get_available_providers()
        if not preferred:
            return available

        # Put preferred provider first, keep others as fallbacks
        preferred_list = [p for p in available if p.name == preferred]
        others = [p for p in available if p.name != preferred]
        return preferred_list + others

    async def generate(
        self,
        messages: list[dict],
        temperature: float | None = None,
        max_tokens: int | None = None,
        preferred_provider: str | None = None,
    ) -> str:
        """Generate with automatic fallback across providers."""
        errors = []

        for provider in self._ordered_providers(preferred_provider):
            try:
                logger.info(f"Trying provider: {provider.name} ({provider.config.model})")
                result = await provider.generate(messages, temperature, max_tokens)
                return result
            except Exception as e:
                error_msg = f"{provider.name}: {e}"
                logger.warning(f"Provider failed: {error_msg}")
                provider.record_error(str(e))
                errors.append(error_msg)

        raise RuntimeError(f"All providers failed: {'; '.join(errors)}")

    async def generate_stream(
        self,
        messages: list[dict],
        temperature: float | None = None,
        max_tokens: int | None = None,
        preferred_provider: str | None = None,
    ) -> AsyncGenerator[str, None]:
        """Stream with automatic fallback across providers."""
        errors = []

        for provider in self._ordered_providers(preferred_provider):
            try:
                logger.info(f"Streaming via: {provider.name} ({provider.config.model})")
                async for token in provider.generate_stream(messages, temperature, max_tokens):
                    yield token
                return
            except Exception as e:
                error_msg = f"{provider.name}: {e}"
                logger.warning(f"Stream provider failed: {error_msg}")
                provider.record_error(str(e))
                errors.append(error_msg)

        raise RuntimeError(f"All stream providers failed: {'; '.join(errors)}")

    def get_status(self) -> dict:
        """Get status of all providers (for /health endpoint)."""
        return {
            "providers": [
                {
                    "name": p.name,
                    "model": p.config.model,
                    "status": p.status.value,
                    "priority": p.config.priority,
                    "metrics": {
                        "total_calls": p.metrics.total_calls,
                        "total_errors": p.metrics.total_errors,
                        "tokens_used": p.metrics.total_tokens_used,
                        "error_rate": round(
                            p.metrics.total_errors / max(p.metrics.total_calls, 1), 3
                        ),
                    },
                }
                for p in self.providers
            ],
            "active_provider": (
                self.get_available_providers()[0].name
                if self.get_available_providers()
                else None
            ),
        }


# Singleton router instance
router = ProviderRouter()
