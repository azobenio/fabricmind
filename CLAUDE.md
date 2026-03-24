# CLAUDE.md - Contexte Projet FabricMind

## Projet en cours : Avant-vente Air Caraibes (Groupe Dubreuil)

### Contexte
- Client : Air Caraibes, filiale du Groupe Dubreuil (autodistribution, automobile, aerien)
- Environnement actuel : AWS + Google Workspace
- Migration vers ecosysteme Microsoft (Entra ID, Fabric, Power BI)
- Scope a evolue : IAM initial -> Data Platform Fabric + Audit Power BI + IAM/Securite
- DSI attend propales rapidement (deadline serree)
- RFP V2 en cours cote client

### 3 Streams de la propale
1. **Data Platform Fabric** (Jean-Marie) : nouveau tenant, setup Fabric, architecture OneLake (Bronze/Silver/Gold), workspaces DEV/TEST/PROD, RBAC, CI/CD
2. **Audit tenants existants** (Jean-Marie) : 2 tenants existants (Air Caraibes + French Bee), Power BI + Power Platform non gouvernes, utilisateurs republient eux-memes (pas de migration)
3. **IAM / Securite** (Nicolas) : Entra ID, synchro forets AD, securisation tenant

### Points cles techniques
- Prerequis : creation tenant + capacite Fabric (F SKU) + acces admin — pas de licences utilisateurs massives au depart
- Synchronisation necessaire avec Microsoft pour contrat entreprise
- Tiering non termine cote client -> hors scope propale (pas sur chemin critique)
- Audit Power BI en V0 : manuel + extraction basique (pas d'outil automatise, API trop long a scripter vs deadline)
- Gouvernance Power BI : structurer workspaces par domaine metier, naming, securite, validation datasets critiques

### Equipe
- Mathieu + Sullivan : historique relation client + AWS
- Jean-Marie : Lead Data / Fabric
- Nicolas : IAM / Securite / Tenant
- Tanguy : support COS starter kit (Power BI non couvert)
- Paul : echanges techniques initiaux (Databricks vs Fabric)

### Posture attendue
- Architecte / Tech Lead Data (pas executant)
- Structurer le chaos, forcer le cadrage, proposer approche pragmatique
- 3 propales independantes, shootees au fur et a mesure
- Base solide et industrialisable, pas de sur-mesure premature

## Dossier documents
- PDFs FabCon dans le repertoire projet pour reference technique Fabric
- Propale commune : espace partage (lien a ajouter)

## Commandes utiles
- `python -m markitdown <file.pptx>` - extraction texte depuis PowerPoint
- `python scripts/office/soffice.py --headless --convert-to pdf <file.pptx>` - conversion PPTX vers PDF
- `pdftoppm -jpeg -r 150 <file.pdf> slide` - conversion PDF vers images pour QA visuel
