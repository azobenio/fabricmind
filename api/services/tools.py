"""
FabricMind — Tool Manifest & Executor.
Inspired by Claw Code tool manifest pattern.
Defines Fabric actions that the AI can suggest or execute.
"""

import logging
from typing import Optional
from dataclasses import dataclass

logger = logging.getLogger("fabricmind.tools")


@dataclass
class ToolDefinition:
    """Definition of an available Fabric tool/action."""
    name: str
    description: str
    category: str
    parameters: dict
    requires_auth: bool = True
    enabled: bool = True


# ============================================================
# TOOL MANIFEST — Fabric Actions
# ============================================================

FABRIC_TOOLS: dict[str, ToolDefinition] = {
    "query_lakehouse_sql": ToolDefinition(
        name="query_lakehouse_sql",
        description="Execute a T-SQL query on a Fabric Lakehouse SQL Endpoint. "
                    "Use this to explore Delta table schemas, count rows, or run analytical queries.",
        category="data_engineering",
        parameters={
            "workspace_id": {"type": "string", "description": "Fabric workspace ID or name"},
            "lakehouse_name": {"type": "string", "description": "Lakehouse name"},
            "query": {"type": "string", "description": "T-SQL query to execute"},
        },
    ),
    "list_lakehouse_tables": ToolDefinition(
        name="list_lakehouse_tables",
        description="List all Delta tables in a Fabric Lakehouse, including row counts and schema info.",
        category="data_engineering",
        parameters={
            "workspace_id": {"type": "string", "description": "Fabric workspace ID"},
            "lakehouse_name": {"type": "string", "description": "Lakehouse name"},
        },
    ),
    "get_pipeline_status": ToolDefinition(
        name="get_pipeline_status",
        description="Check the current status and run history of a Data Factory pipeline.",
        category="pipelines",
        parameters={
            "workspace_id": {"type": "string", "description": "Fabric workspace ID"},
            "pipeline_name": {"type": "string", "description": "Pipeline name"},
            "run_count": {"type": "integer", "description": "Number of recent runs to show", "default": 5},
        },
    ),
    "describe_table_schema": ToolDefinition(
        name="describe_table_schema",
        description="Get the full schema (columns, types, nullable) of a Delta table in a Lakehouse.",
        category="data_engineering",
        parameters={
            "workspace_id": {"type": "string", "description": "Fabric workspace ID"},
            "lakehouse_name": {"type": "string", "description": "Lakehouse name"},
            "table_name": {"type": "string", "description": "Table name"},
        },
    ),
    "get_capacity_metrics": ToolDefinition(
        name="get_capacity_metrics",
        description="Get current Fabric capacity usage metrics (CU consumption, throttling status).",
        category="administration",
        parameters={
            "capacity_id": {"type": "string", "description": "Fabric capacity ID"},
            "time_range": {"type": "string", "description": "Time range (1h, 6h, 24h, 7d)", "default": "24h"},
        },
    ),
    "list_workspace_items": ToolDefinition(
        name="list_workspace_items",
        description="List all items (Lakehouses, Notebooks, Pipelines, Reports) in a Fabric workspace.",
        category="administration",
        parameters={
            "workspace_id": {"type": "string", "description": "Fabric workspace ID"},
            "item_type": {"type": "string", "description": "Filter by type: lakehouse, notebook, pipeline, report, all", "default": "all"},
        },
    ),
    "run_notebook": ToolDefinition(
        name="run_notebook",
        description="Trigger execution of a Fabric Spark notebook.",
        category="data_engineering",
        parameters={
            "workspace_id": {"type": "string", "description": "Fabric workspace ID"},
            "notebook_name": {"type": "string", "description": "Notebook name"},
            "parameters": {"type": "object", "description": "Optional notebook parameters", "default": {}},
        },
    ),
    "get_refresh_history": ToolDefinition(
        name="get_refresh_history",
        description="Get refresh/run history for a semantic model or dataset.",
        category="analytics",
        parameters={
            "workspace_id": {"type": "string", "description": "Fabric workspace ID"},
            "dataset_name": {"type": "string", "description": "Semantic model / dataset name"},
            "count": {"type": "integer", "description": "Number of recent refreshes", "default": 10},
        },
    ),
    "generate_pyspark_code": ToolDefinition(
        name="generate_pyspark_code",
        description="Generate PySpark code for common Fabric operations (read, transform, write Delta tables).",
        category="data_engineering",
        requires_auth=False,
        parameters={
            "operation": {"type": "string", "description": "Operation type: read, write, merge, schema_evolution, scd2, medallion"},
            "table_name": {"type": "string", "description": "Target table name"},
            "details": {"type": "string", "description": "Additional details about the operation"},
        },
    ),
    "generate_pipeline_json": ToolDefinition(
        name="generate_pipeline_json",
        description="Generate a Data Factory pipeline JSON definition for common patterns.",
        category="pipelines",
        requires_auth=False,
        parameters={
            "pattern": {"type": "string", "description": "Pattern: copy_sql_to_lakehouse, incremental_load, orchestration, sharepoint_ingest"},
            "source": {"type": "string", "description": "Source type or connection"},
            "destination": {"type": "string", "description": "Destination lakehouse/warehouse"},
        },
    ),
}


class ToolManifest:
    """
    Registry of available Fabric tools.
    Provides tool discovery and context injection for the LLM.
    """

    def __init__(self):
        self.tools = FABRIC_TOOLS

    def get_tool(self, name: str) -> Optional[ToolDefinition]:
        """Get a tool by name."""
        return self.tools.get(name)

    def list_tools(self, category: str | None = None) -> list[ToolDefinition]:
        """List available tools, optionally filtered by category."""
        tools = list(self.tools.values())
        if category:
            tools = [t for t in tools if t.category == category]
        return [t for t in tools if t.enabled]

    def get_categories(self) -> list[str]:
        """Get unique tool categories."""
        return sorted(set(t.category for t in self.tools.values()))

    def get_tool_descriptions_for_llm(self) -> str:
        """
        Generate a tool description string for LLM system prompt injection.
        This tells the LLM what actions are available.
        """
        lines = ["## Available Fabric Actions", ""]
        lines.append("When the user asks about performing actions on Fabric, "
                     "suggest the relevant tool and explain how to use it.")
        lines.append("")

        for tool in self.list_tools():
            params_str = ", ".join(
                f"`{k}` ({v.get('type', 'string')})"
                for k, v in tool.parameters.items()
            )
            auth_note = " [requires authentication]" if tool.requires_auth else ""
            lines.append(f"- **{tool.name}**: {tool.description}{auth_note}")
            lines.append(f"  Parameters: {params_str}")
            lines.append("")

        return "\n".join(lines)

    def detect_tool_intent(self, query: str) -> Optional[str]:
        """
        Detect if a user query implies a tool action.
        Returns the tool name if detected, None otherwise.
        """
        query_lower = query.lower()

        intent_patterns = {
            "query_lakehouse_sql": [
                "run a query", "execute sql", "query the lakehouse",
                "select from", "show me data from", "count rows",
            ],
            "list_lakehouse_tables": [
                "list tables", "show tables", "what tables",
                "list my tables", "tables in lakehouse",
            ],
            "get_pipeline_status": [
                "pipeline status", "pipeline run", "is my pipeline",
                "pipeline failed", "check pipeline",
            ],
            "describe_table_schema": [
                "table schema", "describe table", "columns in",
                "what columns", "table structure",
            ],
            "get_capacity_metrics": [
                "capacity", "cu usage", "throttling",
                "capacity metrics", "how much capacity",
            ],
            "generate_pyspark_code": [
                "generate code", "pyspark code", "write code for",
                "code example", "how to write", "spark code",
                "merge code", "scd2 code", "medallion code",
            ],
            "generate_pipeline_json": [
                "pipeline json", "create pipeline", "pipeline definition",
                "generate pipeline", "pipeline template",
            ],
            "run_notebook": [
                "run notebook", "execute notebook", "trigger notebook",
                "start notebook",
            ],
        }

        for tool_name, patterns in intent_patterns.items():
            for pattern in patterns:
                if pattern in query_lower:
                    tool = self.get_tool(tool_name)
                    if tool and tool.enabled:
                        logger.info(f"Tool intent detected: {tool_name} (pattern: '{pattern}')")
                        return tool_name

        return None

    def get_status(self) -> dict:
        """Get manifest status for monitoring."""
        tools = self.list_tools()
        return {
            "total_tools": len(self.tools),
            "enabled_tools": len(tools),
            "categories": self.get_categories(),
            "auth_required": sum(1 for t in tools if t.requires_auth),
            "no_auth_required": sum(1 for t in tools if not t.requires_auth),
        }


# Singleton manifest instance
manifest = ToolManifest()
