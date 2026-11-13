/**
 * Practice question bank for DP-600 and DP-700.
 * Original scenario questions written from the public "skills measured" outlines
 * (study guides, October 19, 2026) and Microsoft Learn documentation.
 * They are not real exam questions.
 */

import type { QuizQuestion } from "./api";

type Difficulty = "beginner" | "intermediate" | "advanced";

function q(
  id: number,
  source_hint: string,
  difficulty: Difficulty,
  question: string,
  options: string[],
  correct_index: number,
  explanation: string
): QuizQuestion {
  return { id, question, options, correct_index, explanation, source_hint, difficulty, source_url: LEARN_SOURCES[id] };
}

// Microsoft Learn page that backs each answer (verified to exist and to mention the key concept).
const LEARN_SOURCES: Record<number, string> = {
  6001: "https://learn.microsoft.com/fabric/data-warehouse/share-warehouse-manage-permissions",
  6002: "https://learn.microsoft.com/fabric/fundamentals/roles-workspaces",
  6003: "https://learn.microsoft.com/fabric/data-warehouse/row-level-security",
  6004: "https://learn.microsoft.com/fabric/data-warehouse/column-level-security",
  6005: "https://learn.microsoft.com/fabric/security/service-admin-object-level-security",
  6006: "https://learn.microsoft.com/fabric/governance/endorsement-overview",
  6007: "https://learn.microsoft.com/fabric/fundamentals/endorsement-promote-certify",
  6008: "https://learn.microsoft.com/fabric/governance/information-protection",
  6009: "https://learn.microsoft.com/fabric/cicd/git-integration/git-get-started",
  6010: "https://learn.microsoft.com/fabric/cicd/git-integration/intro-to-git-integration",
  6011: "https://learn.microsoft.com/power-bi/developer/projects/projects-overview",
  6012: "https://learn.microsoft.com/power-bi/connect-data/desktop-data-sources",
  6013: "https://learn.microsoft.com/power-bi/create-reports/desktop-templates",
  6014: "https://learn.microsoft.com/fabric/cicd/deployment-pipelines/intro-to-deployment-pipelines",
  6015: "https://learn.microsoft.com/fabric/cicd/deployment-pipelines/create-rules",
  6016: "https://learn.microsoft.com/fabric/governance/impact-analysis",
  6017: "https://learn.microsoft.com/power-bi/enterprise/service-premium-connect-tools",
  6018: "https://learn.microsoft.com/fabric/governance/onelake-catalog-overview",
  6019: "https://learn.microsoft.com/fabric/real-time-hub/real-time-hub-overview",
  6020: "https://learn.microsoft.com/fabric/onelake/onelake-shortcuts",
  6021: "https://learn.microsoft.com/fabric/fundamentals/decision-guide-lakehouse-warehouse",
  6022: "https://learn.microsoft.com/fabric/real-time-intelligence/event-house-onelake-availability",
  6023: "https://learn.microsoft.com/power-bi/enterprise/onelake-integration-overview",
  6024: "https://learn.microsoft.com/fabric/mirroring/overview",
  6025: "https://learn.microsoft.com/data-integration/gateway/service-gateway-onprem",
  6026: "https://learn.microsoft.com/azure/databricks/pyspark/reference/classes/dataframe/dropduplicates",
  6027: "https://learn.microsoft.com/azure/databricks/pyspark/reference/classes/dataframenafunctions/fill",
  6028: "https://learn.microsoft.com/power-bi/guidance/star-schema",
  6029: "https://learn.microsoft.com/fabric/data-warehouse/dimensional-modeling-dimension-tables",
  6030: "https://learn.microsoft.com/fabric/data-warehouse/migration-assistant",
  6031: "https://learn.microsoft.com/fabric/data-factory/stored-procedure-activity",
  6032: "https://learn.microsoft.com/azure/databricks/pyspark/reference/functions/to_date",
  6033: "https://learn.microsoft.com/sql/t-sql/queries/select-having-transact-sql",
  6034: "https://learn.microsoft.com/fabric/data-warehouse/dimensional-modeling-dimension-tables",
  6035: "https://learn.microsoft.com/fabric/data-warehouse/visual-query-editor",
  6036: "https://learn.microsoft.com/kusto/query/bin-function?view=microsoft-fabric",
  6037: "https://learn.microsoft.com/kusto/query/ago-function?view=microsoft-fabric",
  6038: "https://learn.microsoft.com/kusto/query/top-operator?view=microsoft-fabric",
  6039: "https://learn.microsoft.com/sql/t-sql/functions/rank-transact-sql",
  6040: "https://learn.microsoft.com/dax/summarizecolumns-function-dax",
  6041: "https://learn.microsoft.com/dax/all-function-dax",
  6042: "https://learn.microsoft.com/fabric/data-warehouse/query-warehouse",
  6043: "https://learn.microsoft.com/fabric/fundamentals/direct-lake-overview",
  6044: "https://learn.microsoft.com/power-bi/guidance/relationships-many-to-many",
  6045: "https://learn.microsoft.com/dax/var-dax",
  6046: "https://learn.microsoft.com/dax/sumx-function-dax",
  6047: "https://learn.microsoft.com/power-bi/transform-model/calculation-groups",
  6048: "https://learn.microsoft.com/power-bi/create-reports/desktop-dynamic-format-strings",
  6049: "https://learn.microsoft.com/power-bi/create-reports/power-bi-field-parameters",
  6050: "https://learn.microsoft.com/power-bi/enterprise/service-premium-large-models",
  6051: "https://learn.microsoft.com/fabric/fundamentals/direct-lake-overview",
  6052: "https://learn.microsoft.com/dax/offset-function-dax",
  6053: "https://learn.microsoft.com/fabric/fundamentals/direct-lake-how-it-works",
  6054: "https://learn.microsoft.com/fabric/fundamentals/direct-lake-how-it-works",
  6055: "https://learn.microsoft.com/fabric/fundamentals/direct-lake-develop",
  6056: "https://learn.microsoft.com/fabric/fundamentals/direct-lake-how-it-works",
  6057: "https://learn.microsoft.com/power-bi/connect-data/incremental-refresh-overview",
  6058: "https://learn.microsoft.com/power-bi/create-reports/desktop-performance-analyzer",
  6059: "https://learn.microsoft.com/dax/best-practices/dax-avoid-avoid-filter-as-filter-argument",
  6060: "https://learn.microsoft.com/fabric/fundamentals/direct-lake-understand-storage",
  7001: "https://learn.microsoft.com/fabric/data-engineering/configure-high-concurrency-session-notebooks-in-pipelines",
  7002: "https://learn.microsoft.com/fabric/data-engineering/native-execution-engine-overview",
  7003: "https://learn.microsoft.com/fabric/data-engineering/configure-starter-pools",
  7004: "https://learn.microsoft.com/fabric/governance/domains",
  7005: "https://learn.microsoft.com/sql/tools/sql-database-projects/sql-database-projects",
  7006: "https://learn.microsoft.com/fabric/cicd/git-integration/git-get-started",
  7007: "https://learn.microsoft.com/fabric/cicd/variable-library/variable-library-overview",
  7008: "https://learn.microsoft.com/fabric/data-warehouse/dynamic-data-masking",
  7009: "https://learn.microsoft.com/fabric/data-warehouse/howto-dynamic-data-masking",
  7010: "https://learn.microsoft.com/fabric/admin/track-user-activities",
  7011: "https://learn.microsoft.com/fabric/onelake/security/get-started-onelake-security",
  7012: "https://learn.microsoft.com/fabric/fundamentals/roles-workspaces",
  7013: "https://learn.microsoft.com/fabric/fundamentals/decision-guide-pipeline-dataflow-spark",
  7014: "https://learn.microsoft.com/fabric/data-factory/pipeline-storage-event-triggers",
  7015: "https://learn.microsoft.com/fabric/data-engineering/author-execute-notebook",
  7016: "https://learn.microsoft.com/fabric/data-factory/expression-language",
  7017: "https://learn.microsoft.com/fabric/data-engineering/notebookutils/notebookutils-notebook-run",
  7018: "https://learn.microsoft.com/fabric/data-factory/tutorial-incremental-copy-data-warehouse-lakehouse",
  7019: "https://learn.microsoft.com/fabric/data-engineering/low-shuffle-merge",
  7020: "https://learn.microsoft.com/fabric/data-warehouse/dimensional-modeling-load-tables",
  7021: "https://learn.microsoft.com/fabric/onelake/onelake-shortcuts",
  7022: "https://learn.microsoft.com/fabric/fundamentals/decision-guide-pipeline-dataflow-spark",
  7023: "https://learn.microsoft.com/azure/databricks/pyspark/reference/classes/groupeddata/agg",
  7024: "https://learn.microsoft.com/fabric/data-factory/foreach-activity",
  7025: "https://learn.microsoft.com/kusto/management/update-policy?view=microsoft-fabric",
  7026: "https://learn.microsoft.com/fabric/real-time-intelligence/event-streams/overview",
  7027: "https://learn.microsoft.com/fabric/data-engineering/lakehouse-streaming-data",
  7028: "https://learn.microsoft.com/fabric/real-time-intelligence/event-streams/process-events-using-sql-code-editor",
  7029: "https://learn.microsoft.com/fabric/real-time-intelligence/eventhouse",
  7030: "https://learn.microsoft.com/fabric/real-time-intelligence/query-acceleration-overview",
  7031: "https://learn.microsoft.com/fabric/real-time-intelligence/data-policies",
  7032: "https://learn.microsoft.com/fabric/admin/monitoring-hub",
  7033: "https://learn.microsoft.com/fabric/enterprise/metrics-app",
  7034: "https://learn.microsoft.com/fabric/real-time-intelligence/data-activator/activator-introduction",
  7035: "https://learn.microsoft.com/fabric/data-factory/activity-overview",
  7036: "https://learn.microsoft.com/fabric/data-engineering/delta-lake-schema-evolution",
  7037: "https://learn.microsoft.com/fabric/onelake/create-adls-shortcut",
  7038: "https://learn.microsoft.com/kusto/management/ingestion-failures?view=microsoft-fabric",
  7039: "https://learn.microsoft.com/fabric/data-engineering/delta-optimization-and-v-order",
  7040: "https://learn.microsoft.com/fabric/data-engineering/delta-lake-vacuum",
  7041: "https://learn.microsoft.com/fabric/data-engineering/delta-optimization-and-v-order",
  7042: "https://learn.microsoft.com/fabric/data-warehouse/statistics",
  7043: "https://learn.microsoft.com/fabric/data-engineering/spark-best-practices-development-monitoring",
  7044: "https://learn.microsoft.com/fabric/data-factory/foreach-activity",
};

// ─── DP-600 · Implementing Analytics Solutions Using Microsoft Fabric ──────

const DP600_EXAM: QuizQuestion[] = [
  // --- Maintain a data analytics solution: security and governance ---
  q(6001, "Security & Governance", "intermediate",
    "Finance analysts must query one lakehouse with T-SQL through its SQL analytics endpoint. They must not see the other items in the workspace. What should you do?",
    [
      "Add the analysts to the workspace Viewer role",
      "Share the lakehouse with them and grant the ReadData permission",
      "Add the analysts to the workspace Contributor role",
      "Share the lakehouse with them and grant only the ReadAll permission",
    ], 1,
    "Item sharing gives access to a single item without a workspace role. ReadData allows T-SQL reads through the SQL analytics endpoint. ReadAll is for OneLake/Spark access, and a workspace role would expose every item."),
  q(6002, "Security & Governance", "beginner",
    "A project lead must be able to add Contributors and share items, but must not delete the workspace or add other Admins. Which workspace role should you assign?",
    ["Viewer", "Contributor", "Member", "Admin"], 2,
    "Member can view, modify and share content and add users with Member or lower roles. Only Admin can delete the workspace or add Admins; Contributor can't share."),
  q(6003, "Security & Governance", "intermediate",
    "In a Fabric warehouse, sales reps must see only the rows of the Sales table that belong to their own region. What should you implement?",
    [
      "Dynamic data masking on the Region column",
      "Column-level security on the Sales table",
      "A security policy with an inline table-valued function as filter predicate (row-level security)",
      "A sensitivity label on the warehouse",
    ], 2,
    "Row-level security in the warehouse uses CREATE SECURITY POLICY with a filter predicate implemented as an inline table-valued function."),
  q(6004, "Security & Governance", "intermediate",
    "An HR group must query the dbo.Employee table in a warehouse but must never be able to read the Salary column. Other columns stay visible. What should you use?",
    [
      "Grant SELECT only on the permitted columns (column-level security)",
      "Add a default() dynamic data mask on Salary",
      "Create a row-level security policy",
      "Apply a Highly Confidential sensitivity label",
    ], 0,
    "Column-level security restricts which columns a principal can read. Dynamic data masking only obfuscates values and can be bypassed by inference, so it's not a security boundary."),
  q(6005, "Security & Governance", "advanced",
    "In a semantic model, members of the 'Sales' role must not even see that a 'Compensation' table exists. Which feature meets this requirement?",
    ["Row-level security", "Object-level security", "Dynamic data masking", "Perspectives"], 1,
    "Object-level security (OLS) hides tables or columns from a role, including their metadata. Perspectives only simplify the view and aren't a security feature."),
  q(6006, "Security & Governance", "beginner",
    "A lakehouse holds the official customer list that every team must treat as the single source of truth. Which endorsement badge fits best?",
    ["Promoted", "Certified", "Master data", "Featured"], 2,
    "Master data marks an item as a core, authoritative source of organizational data. Only users designated by a Fabric administrator can apply it, and it only applies to data items."),
  q(6007, "Security & Governance", "beginner",
    "A Contributor wants to signal that their semantic model is ready for reuse, without waiting for a review by designated certifiers. What can they do?",
    ["Certify the semantic model", "Promote the semantic model", "Label it as master data", "Apply a sensitivity label"], 1,
    "Any user with write permission on an item can promote it. Certification and master data require users designated by a Fabric administrator."),
  q(6008, "Security & Governance", "beginner",
    "Where are the sensitivity labels that you apply to Fabric items defined and managed?",
    ["In the Fabric admin portal tenant settings", "In Microsoft Purview Information Protection", "In each workspace's settings", "In the semantic model's properties"], 1,
    "Fabric uses the sensitivity labels published from Microsoft Purview Information Protection; the Fabric admin portal only controls whether labeling is enabled."),

  // --- Maintain the analytics development lifecycle ---
  q(6009, "Lifecycle & CI/CD", "beginner",
    "Which workspace role is required to connect a Fabric workspace to a Git repository?",
    ["Admin", "Member", "Contributor", "Any role with write permission"], 0,
    "Only workspace Admins can connect a workspace to a Git repository. Contributors and above can then commit and update once it's connected."),
  q(6010, "Lifecycle & CI/CD", "beginner",
    "Which Git providers can a Fabric workspace connect to for version control?",
    ["Azure DevOps (Azure Repos) and GitHub", "Only Azure DevOps", "GitLab and Bitbucket", "Any provider that supports SSH"], 0,
    "Fabric Git integration supports Azure DevOps repositories and GitHub (including GitHub Enterprise)."),
  q(6011, "Lifecycle & CI/CD", "beginner",
    "Report authors want their Power BI Desktop work stored as text-based files so changes can be diffed and reviewed in pull requests. Which format should they save as?",
    ["Power BI file (.pbix)", "Power BI template (.pbit)", "Power BI project (.pbip)", "Power BI data source (.pbids)"], 2,
    "A Power BI project (.pbip) saves the report and semantic model definitions as folders of text files suitable for source control."),
  q(6012, "Lifecycle & CI/CD", "beginner",
    "You want to give report authors a file that opens Power BI Desktop with the connection to your warehouse already configured, but no report or model. Which file should you create?",
    [".pbids", ".pbit", ".pbip", ".pbix"], 0,
    "A Power BI data source file (.pbids) only contains connection information, so authors start from a preconfigured data source."),
  q(6013, "Lifecycle & CI/CD", "intermediate",
    "You need to distribute a reusable starting point that includes report pages, the model, measures and parameters, but none of the data. What should you share?",
    ["A .pbix file with data removed manually", "A Power BI template (.pbit)", "A .pbids file", "A shared semantic model"], 1,
    "A .pbit template contains the report and model definitions without the imported data; users are prompted for parameters when they open it."),
  q(6014, "Lifecycle & CI/CD", "intermediate",
    "Your release process needs four environments: Development, Test, UAT and Production. How should you configure the deployment pipeline?",
    [
      "Create a pipeline with four stages; the stage count can't be changed after creation",
      "Create the default three-stage pipeline, then add a fourth stage later",
      "Chain two deployment pipelines, because a pipeline is limited to three stages",
      "Use one stage and switch workspaces for each environment",
    ], 0,
    "A deployment pipeline can have 2 to 10 stages (3 by default). The number of stages and their names are set when you create the pipeline and are permanent."),
  q(6015, "Lifecycle & CI/CD", "intermediate",
    "After deploying from Development to Test, the semantic model in Test must connect to the Test database instead of the Development one. What should you configure?",
    ["A deployment rule on the Test stage", "A new Git branch for Test", "Row-level security on the Test model", "A gateway cluster"], 0,
    "Deployment rules (data source or parameter rules) set on the target stage change connection details automatically when content is deployed."),
  q(6016, "Lifecycle & CI/CD", "intermediate",
    "Before renaming a column in a lakehouse table, you need to know which semantic models and reports depend on it and notify their owners. What should you use?",
    ["Monitoring hub", "Impact analysis from the lineage view", "The Capacity Metrics app", "Deployment history"], 1,
    "Impact analysis lists downstream items and workspaces affected by a change and lets you notify their contacts."),
  q(6017, "Lifecycle & CI/CD", "advanced",
    "You want to deploy semantic model changes with Tabular Editor and ALM Toolkit. What must be enabled first?",
    [
      "The XMLA endpoint in read-write mode for the capacity",
      "Git integration on the workspace",
      "Large semantic model storage format only",
      "The SQL analytics endpoint of the lakehouse",
    ], 0,
    "External tools write model metadata through the XMLA endpoint, which must be set to Read Write in the capacity settings."),

  // --- Prepare data: get data ---
  q(6018, "Get Data", "beginner",
    "A business analyst wants to browse endorsed lakehouses, warehouses and semantic models across the organization and check their owners. Where should they look?",
    ["OneLake catalog", "Real-Time hub", "Monitoring hub", "Deployment pipelines"], 0,
    "The OneLake catalog is the central place to discover and explore Fabric data items, with endorsement, owner and lineage details."),
  q(6019, "Get Data", "beginner",
    "You need to discover the event streams and streaming data sources available in your tenant. Which experience is designed for this?",
    ["OneLake catalog", "Real-Time hub", "Data Factory", "Admin monitoring workspace"], 1,
    "Real-Time hub lists streaming data and event sources across the organization and lets you connect to them."),
  q(6020, "Get Data", "beginner",
    "Data already lands in Azure Data Lake Storage Gen2. You must query it from a lakehouse without copying or duplicating it. What should you create?",
    ["A Copy activity in a pipeline", "A OneLake shortcut", "A Dataflow Gen2", "A mirrored database"], 1,
    "A shortcut is a reference to data stored elsewhere; it appears in OneLake without moving or copying the data."),
  q(6021, "Get Data", "intermediate",
    "A team skilled in T-SQL needs full DML (INSERT, UPDATE, DELETE) and multi-table transactions on its curated layer. Which data store should you choose?",
    ["Lakehouse queried through its SQL analytics endpoint", "Warehouse", "Eventhouse", "Power BI dataflow"], 1,
    "A Fabric warehouse supports full T-SQL DML and transactions. The lakehouse SQL analytics endpoint is read-only for tables."),
  q(6022, "Get Data", "intermediate",
    "You want data ingested into a KQL database to be readable as Delta tables from a lakehouse and Direct Lake semantic models, without building a copy job. What should you enable?",
    ["Query acceleration", "OneLake availability on the KQL database", "A materialized view", "Mirroring"], 1,
    "OneLake availability writes the Eventhouse data to OneLake in Delta format, so other engines can read one logical copy."),
  q(6023, "Get Data", "advanced",
    "An Import-mode semantic model holds cleaned reference tables that data engineers want to reuse in Spark. What lets them read those tables from OneLake?",
    ["OneLake integration for semantic models", "Direct Lake on SQL", "XMLA read-only endpoint", "Analyze in Excel"], 0,
    "OneLake integration for Import semantic models writes the model's tables to OneLake as Delta tables, where other Fabric engines can read them."),
  q(6024, "Get Data", "intermediate",
    "An operational Azure SQL Database must be replicated into Fabric in near real time as Delta tables, with no pipelines to maintain. What should you use?",
    ["A scheduled Copy activity", "Mirroring", "A OneLake shortcut", "Dataflow Gen2 with incremental refresh"], 1,
    "Mirroring continuously replicates supported databases into OneLake as Delta tables without ETL pipelines."),
  q(6025, "Get Data", "beginner",
    "A pipeline must copy data from a SQL Server hosted in your on-premises datacenter. What's required?",
    ["An on-premises data gateway", "A OneLake shortcut", "A virtual network data gateway only", "Nothing, Fabric connects directly"], 0,
    "Fabric reaches on-premises sources through an on-premises data gateway installed on your network."),

  // --- Prepare data: transform data ---
  q(6026, "Transform Data", "beginner",
    "A PySpark DataFrame contains several rows per CustomerID. You must keep only one row per customer. Which method should you use?",
    ["df.distinct()", "df.dropDuplicates([\"CustomerID\"])", "df.dropna()", "df.groupBy(\"CustomerID\").count()"], 1,
    "dropDuplicates with a subset of columns removes rows that share the same values for those columns. distinct() compares every column."),
  q(6027, "Transform Data", "beginner",
    "Null values in the Quantity column must be replaced with 0 before aggregation. Which PySpark statement does this?",
    ["df.dropna(subset=[\"Quantity\"])", "df.fillna(0, subset=[\"Quantity\"])", "df.filter(\"Quantity IS NOT NULL\")", "df.replace(None, 0)"], 1,
    "fillna (or na.fill) replaces nulls with a value, optionally only in the listed columns. dropna and filter remove the rows instead."),
  q(6028, "Transform Data", "intermediate",
    "Product category names are stored in a separate Category table linked to Product. To simplify your star schema for reporting, what should you do?",
    [
      "Keep the snowflake design and add a bidirectional relationship",
      "Denormalize the category columns into the Product dimension",
      "Move the category columns into the fact table",
      "Create a many-to-many relationship between Product and Category",
    ], 1,
    "A star schema denormalizes hierarchy levels (like category) into one dimension table, which simplifies the model and filtering."),
  q(6029, "Transform Data", "intermediate",
    "Reports must show which sales region a customer belonged to at the time of each order, even after they move. How should you design the customer dimension?",
    [
      "Overwrite the region on change (Type 1)",
      "Add a new row with effective dates and a current flag on change (Type 2)",
      "Store the region only in the fact table as text",
      "Delete and reload the dimension every night",
    ], 1,
    "A Type 2 slowly changing dimension keeps history by adding a new row (new surrogate key) with validity dates when tracked attributes change."),
  q(6030, "Transform Data", "intermediate",
    "In a warehouse, you need a reusable object that takes a @Year parameter and can be used in the FROM clause of other queries. What should you create?",
    ["A view", "An inline table-valued function", "A stored procedure", "A multi-statement table-valued function"], 1,
    "An inline table-valued function is parameterized and returns a table usable in FROM. Views take no parameters, and multi-statement TVFs aren't supported in Fabric Data Warehouse."),
  q(6031, "Transform Data", "intermediate",
    "A nightly warehouse load runs several dependent INSERT and UPDATE steps and must be called from a pipeline with a load-date parameter. What should you implement?",
    ["A view called by a Copy activity", "A stored procedure called by a Stored procedure or Script activity", "A Dataflow Gen2", "A KQL function"], 1,
    "Stored procedures encapsulate multi-step parameterized T-SQL logic, and pipelines can run them with the Stored procedure or Script activity."),
  q(6032, "Transform Data", "beginner",
    "The OrderDate column was loaded as a string such as '2026-03-01'. Time intelligence needs a real date type. Which PySpark expression converts it?",
    ["col(\"OrderDate\").cast(\"int\")", "to_date(col(\"OrderDate\"), \"yyyy-MM-dd\")", "lit(\"OrderDate\")", "date_format(col(\"OrderDate\"), \"yyyy\")"], 1,
    "to_date parses a string into a DateType using the given pattern. date_format does the opposite and returns a string."),
  q(6033, "Transform Data", "beginner",
    "In T-SQL, you need only the regions whose total sales exceed 100,000. Which clause filters on the aggregated value?",
    ["WHERE", "HAVING", "ORDER BY", "TOP"], 1,
    "HAVING filters groups after GROUP BY aggregation. WHERE filters individual rows before aggregation."),
  q(6034, "Transform Data", "intermediate",
    "Some fact rows reference a ProductKey that doesn't exist in the Product dimension. Totals must stay complete in reports. What's the recommended approach?",
    [
      "Delete the fact rows without a match",
      "Map them to an 'Unknown' dimension member (for example key -1)",
      "Leave the key null and use a many-to-many relationship",
      "Duplicate the fact rows into a separate table",
    ], 1,
    "Assigning unmatched rows to an Unknown member preserves totals and keeps relationships valid."),

  // --- Prepare data: query and analyze ---
  q(6035, "Query & Analyze", "beginner",
    "An analyst who doesn't write SQL must filter and aggregate warehouse tables with a drag-and-drop canvas. Which tool should they use?",
    ["Visual query editor", "KQL queryset", "Notebook", "DAX query view"], 0,
    "The Visual query editor builds queries graphically (Power Query style) and generates the SQL for you."),
  q(6036, "Query & Analyze", "beginner",
    "In KQL, you need the number of events per 5-minute interval. Which statement is correct?",
    [
      "Events | summarize count() by bin(Timestamp, 5m)",
      "Events | count by Timestamp % 5m",
      "Events | extend bucket = 5m | count",
      "Events | top 5 by Timestamp",
    ], 0,
    "summarize with bin() groups timestamps into fixed-size buckets and aggregates each bucket."),
  q(6037, "Query & Analyze", "beginner",
    "Which KQL filter keeps only the records from the last hour?",
    ["| where Timestamp > ago(1h)", "| take 1h", "| where Timestamp > now() + 1h", "| limit ago(1h)"], 0,
    "ago(1h) returns the time one hour before now, so the predicate keeps recent records."),
  q(6038, "Query & Analyze", "intermediate",
    "You need the 10 devices with the highest error count in KQL. Why use top instead of take?",
    [
      "take returns arbitrary rows without sorting; top sorts by the given column first",
      "top is faster because it skips sorting",
      "take only works on tables with fewer than 10 rows",
      "There is no difference",
    ], 0,
    "take (limit) returns any N rows with no guaranteed order. top N by Column desc sorts and returns the first N."),
  q(6039, "Query & Analyze", "intermediate",
    "In T-SQL, you need to rank products by sales within each category. Which expression should you use?",
    [
      "RANK() OVER (PARTITION BY Category ORDER BY Sales DESC)",
      "RANK() OVER (ORDER BY Category)",
      "COUNT(*) OVER (PARTITION BY Sales)",
      "GROUP BY Category, Sales",
    ], 0,
    "PARTITION BY restarts the ranking for each category, and ORDER BY Sales DESC ranks the highest seller first."),
  q(6040, "Query & Analyze", "intermediate",
    "In DAX query view, you want a table with total sales by year. Which query should you run?",
    [
      "EVALUATE SUMMARIZECOLUMNS('Date'[Year], \"Sales\", [Total Sales])",
      "SELECT Year, SUM(Sales) FROM Sales GROUP BY Year",
      "EVALUATE [Total Sales]",
      "Sales | summarize sum(Amount) by Year",
    ], 0,
    "DAX queries start with EVALUATE and must return a table; SUMMARIZECOLUMNS groups by columns and adds measures."),
  q(6041, "Query & Analyze", "intermediate",
    "A measure must return each product's share of total sales, ignoring the product filter for the denominator. Which DAX is correct?",
    [
      "DIVIDE([Sales], CALCULATE([Sales], ALL('Product')))",
      "DIVIDE([Sales], [Sales])",
      "DIVIDE([Sales], FILTER('Product', [Sales] > 0))",
      "[Sales] / SUM('Product'[ProductKey])",
    ], 0,
    "CALCULATE with ALL('Product') removes product filters, giving the grand total for the denominator. DIVIDE handles division by zero."),
  q(6042, "Query & Analyze", "advanced",
    "A warehouse query must join a warehouse table with a table in a lakehouse in the same workspace, without copying data. How?",
    [
      "Use three-part naming (Lakehouse.schema.table) in a cross-database query",
      "It's impossible; copy the table first",
      "Create a linked server",
      "Use OPENROWSET over the lakehouse files only",
    ], 0,
    "The Fabric warehouse supports cross-database queries with three-part names against other warehouses and SQL analytics endpoints in the same workspace."),

  // --- Implement and manage semantic models: design and build ---
  q(6043, "Semantic Model Design", "beginner",
    "A semantic model must report on very large Delta tables in a lakehouse with near-current data and without scheduled import refreshes. Which storage mode fits best?",
    ["Import", "DirectQuery", "Direct Lake", "Dual"], 2,
    "Direct Lake loads columns directly from Delta tables in OneLake, giving Import-like performance without copying data on a refresh schedule."),
  q(6044, "Semantic Model Design", "intermediate",
    "Customers can share several bank accounts, and each account can belong to several customers. How should you model this?",
    [
      "A bridge table between Customer and Account with one-to-many relationships",
      "A single many-to-one relationship from Account to Customer",
      "Merge Customer and Account into one table",
      "Two inactive relationships",
    ], 0,
    "A bridge (factless) table resolves the many-to-many relationship; filters flow through it to the account facts."),
  q(6045, "Semantic Model Design", "beginner",
    "A measure evaluates [Sales LY] twice in the same expression. How can you make it easier to read and avoid double evaluation?",
    ["Store it in a VAR and reference the variable", "Use a calculated column", "Wrap it in FILTER", "Use EARLIER"], 0,
    "Variables are evaluated once in the context where they're defined, which improves readability and often performance."),
  q(6046, "Semantic Model Design", "intermediate",
    "Margin must be computed per row as Quantity × (UnitPrice − UnitCost) and then summed. Which DAX function should you use?",
    ["SUM", "SUMX", "CALCULATE", "DISTINCTCOUNT"], 1,
    "SUMX is an iterator: it evaluates the expression row by row over a table, then adds the results. SUM only aggregates a single column."),
  q(6047, "Semantic Model Design", "intermediate",
    "You must offer YTD, QTD and Prior Year versions of 30 base measures without writing 90 new measures. What should you implement?",
    ["Field parameters", "A calculation group", "Dynamic format strings", "Perspectives"], 1,
    "A calculation group applies calculation items (YTD, QTD, PY) to any measure in context, avoiding measure explosion."),
  q(6048, "Semantic Model Design", "intermediate",
    "A Sales Amount measure must display the currency symbol of the currency the user selects in a slicer. What should you use?",
    ["Dynamic format strings for measures", "A calculated column with FORMAT()", "Field parameters", "A what-if parameter"], 0,
    "Dynamic format strings let a measure's format be defined by a DAX expression while keeping the value numeric."),
  q(6049, "Semantic Model Design", "beginner",
    "Report users want to switch a chart's axis between Product, Region and Customer with a slicer. What should you create?",
    ["Field parameters", "A calculation group", "Bookmarks for each axis", "Three separate pages"], 0,
    "Field parameters let users dynamically change the fields (columns or measures) used in a visual."),
  q(6050, "Semantic Model Design", "intermediate",
    "An Import semantic model on a Fabric capacity is expected to grow beyond 10 GB. What should you enable?",
    ["Large semantic model storage format", "Direct Lake on SQL", "Query caching", "Automatic aggregations only"], 0,
    "Large semantic model storage format lets models grow beyond the default size limit, up to the capacity's memory limit, and improves XMLA write performance."),
  q(6051, "Semantic Model Design", "advanced",
    "A model uses Direct Lake tables from a lakehouse and must also include a small Import table loaded from an Excel file. Which Direct Lake option supports this?",
    ["Direct Lake on SQL analytics endpoint", "Direct Lake on OneLake", "Neither, Direct Lake can't be combined", "Both, equally"], 1,
    "Direct Lake on OneLake supports composite models with Import tables. Direct Lake on SQL doesn't support composite modeling."),
  q(6052, "Semantic Model Design", "advanced",
    "A visual must compare each month with the previous month in its current sort order, without a date-based time intelligence function. Which DAX function fits?",
    ["OFFSET", "EARLIER", "RANKX", "LOOKUPVALUE"], 0,
    "OFFSET is a window function that returns a row relative to the current one (for example -1 for the previous month)."),

  // --- Implement and manage semantic models: optimize ---
  q(6053, "Semantic Model Optimization", "advanced",
    "A Direct Lake on SQL model reads a warehouse table that has SQL row-level security. Queries get slow because they fall back to DirectQuery. You'd rather have them fail than fall back. What should you set?",
    ["DirectLakeBehavior = DirectLakeOnly", "DirectLakeBehavior = Automatic", "Storage mode = Dual", "Automatic page refresh"], 0,
    "SQL RLS triggers DirectQuery fallback with Direct Lake on SQL. DirectLakeOnly disables fallback, so those queries fail instead of switching to DirectQuery."),
  q(6054, "Semantic Model Optimization", "intermediate",
    "What happens with Direct Lake on OneLake when a query can't be served in Direct Lake mode?",
    [
      "It falls back to DirectQuery through the SQL analytics endpoint",
      "It never falls back to DirectQuery; it runs only in DirectLakeOnly mode",
      "It switches the table to Import",
      "It retries with Dual mode",
    ], 1,
    "Direct Lake on OneLake isn't coupled with the SQL analytics endpoint and doesn't support DirectQuery fallback."),
  q(6055, "Semantic Model Optimization", "advanced",
    "Your model must enforce security rules defined at the SQL analytics endpoint in delegated mode (RLS, CLS, OLS). Which Direct Lake option should you choose?",
    ["Direct Lake on OneLake", "Direct Lake on SQL", "Import mode only", "Either one, SQL rules are always applied"], 1,
    "Direct Lake on SQL relies on the SQL analytics endpoint for permission checks; Direct Lake on OneLake doesn't apply SQL-based security."),
  q(6056, "Semantic Model Optimization", "intermediate",
    "A Direct Lake model still shows yesterday's data after new rows were written to the Delta table. Automatic updates are turned off. What should you do?",
    ["Refresh (reframe) the semantic model", "Run VACUUM on the table", "Switch to DirectQuery", "Clear the browser cache"], 0,
    "A Direct Lake refresh (framing) points the model to the latest Delta version. Without automatic updates, the model keeps the last framed version."),
  q(6057, "Semantic Model Optimization", "intermediate",
    "You configure incremental refresh on an Import table. Which parameters must exist in Power Query?",
    [
      "RangeStart and RangeEnd of type Date/Time",
      "StartDate and EndDate of type Text",
      "Year and Month of type Number",
      "No parameters are needed",
    ], 0,
    "Incremental refresh requires the reserved RangeStart and RangeEnd Date/Time parameters, used to filter the partition ranges."),
  q(6058, "Semantic Model Optimization", "beginner",
    "A report page is slow and you need to find which visual's DAX query takes the longest. What should you use first?",
    ["Performance analyzer in Power BI Desktop", "Monitoring hub", "Deployment pipeline history", "Lineage view"], 0,
    "Performance analyzer records the duration of each visual, including DAX query and rendering time, and lets you copy the query."),
  q(6059, "Semantic Model Optimization", "advanced",
    "Which filter argument usually performs better inside CALCULATE?",
    [
      "'Product'[Color] = \"Red\"",
      "FILTER('Product', 'Product'[Color] = \"Red\")",
      "FILTER(ALL('Sales'), RELATED('Product'[Color]) = \"Red\")",
      "They're always identical",
    ], 0,
    "A simple column predicate filters a single column. FILTER over a whole table iterates every row and keeps all its columns in the filter context."),
  q(6060, "Semantic Model Optimization", "intermediate",
    "A Direct Lake table exceeds the Parquet file-count guardrail because of many small appends. What should you do?",
    ["Run OPTIMIZE on the Delta table to compact files", "Increase the semantic model's refresh frequency", "Switch the report to Import mode only", "Run VACUUM with 0 hours retention"], 0,
    "OPTIMIZE (bin compaction) merges small Parquet files into fewer large ones, bringing the table back within Direct Lake guardrails."),
];

// ─── DP-700 · Implementing Data Engineering Solutions Using Microsoft Fabric ─

const DP700_EXAM: QuizQuestion[] = [
  // --- Implement and manage: workspace settings ---
  q(7001, "Workspace Settings", "intermediate",
    "A pipeline runs eight notebooks and each one waits for its own Spark session. The notebooks use the same default lakehouse and compute settings. What should you enable?",
    ["High concurrency for pipelines running multiple notebooks", "Autoscale billing", "A larger starter pool only", "Dynamic allocation off"], 0,
    "High concurrency mode lets compatible notebooks share one Spark session (same user, default lakehouse and compute settings), removing most startup time."),
  q(7002, "Workspace Settings", "intermediate",
    "You want faster Spark SQL and DataFrame workloads without changing code, using vectorized columnar processing. What should you enable in the environment?",
    ["The native execution engine", "Intelligent cache only", "High concurrency", "V-Order on reads"], 0,
    "The native execution engine accelerates Spark queries with vectorized, columnar execution; you enable it in the environment's Acceleration settings."),
  q(7003, "Workspace Settings", "beginner",
    "Which workspace role is required to customize the workspace starter pool (autoscale and executor limits)?",
    ["Admin", "Member", "Contributor", "Viewer"], 0,
    "Customizing the starter pool in workspace Spark settings requires the Admin role."),
  q(7004, "Workspace Settings", "beginner",
    "You want to group the Finance and Sales workspaces by business area so governance settings can be delegated and data is easier to discover. What should you configure?",
    ["Domains", "Deployment pipelines", "Capacities", "Folders"], 0,
    "Domains group workspaces by business area, support delegated settings and help users discover data in the OneLake catalog."),

  // --- Implement and manage: lifecycle ---
  q(7005, "Lifecycle Management", "intermediate",
    "You want a warehouse schema stored in source control, built into a .dacpac and deployed by a release pipeline. What should you use?",
    ["A SQL database project", "A Power BI project (.pbip)", "A notebook", "A deployment rule"], 0,
    "SQL database projects keep database objects as code; the build produces a .dacpac that can be deployed with SqlPackage or CI/CD tooling."),
  q(7006, "Lifecycle Management", "beginner",
    "A teammate merged changes into the Git branch your workspace is connected to. How do you bring them into the workspace?",
    ["Select Update in source control", "Select Commit", "Create a new workspace", "Redeploy from a deployment pipeline"], 0,
    "Update pulls the latest commits from the connected branch into the workspace; Commit pushes workspace changes to Git."),
  q(7007, "Lifecycle Management", "advanced",
    "Pipelines must use a different lakehouse ID and connection in Dev, Test and Prod, without editing them after each deployment. What's the recommended approach?",
    [
      "A variable library with one value set per stage, referenced by the pipelines",
      "Hard-coding values and editing them after each deployment",
      "One Git branch per environment with different pipeline JSON",
      "Workspace folders",
    ], 0,
    "A variable library stores per-stage value sets; items reference the variables, so the right values apply after deployment."),

  // --- Implement and manage: security and governance ---
  q(7008, "Security & Governance", "intermediate",
    "A dynamic data mask on the Email column works for a test user, but a workspace Contributor still sees full email addresses. Why?",
    [
      "Admin, Member and Contributor have CONTROL on the warehouse, which includes UNMASK",
      "Masks only apply to the SQL analytics endpoint",
      "The mask must be recreated for each role",
      "Contributors bypass all T-SQL security",
    ], 0,
    "Workspace Admin, Member and Contributor roles have CONTROL on the database, which includes UNMASK, so they see unmasked data."),
  q(7009, "Security & Governance", "beginner",
    "One auditor without a workspace role must see the real SSN values in a masked column. What should you run?",
    ["GRANT UNMASK ON dbo.Customer(SSN) TO [auditor]", "ALTER COLUMN SSN DROP MASKED", "GRANT ALTER ANY MASK TO [auditor]", "ADD the auditor to the Viewer role"], 0,
    "UNMASK can be granted at database, schema, table or column level. ALTER ANY MASK lets someone manage masks, not read unmasked values."),
  q(7010, "Security & Governance", "beginner",
    "Compliance asks who exported data from a semantic model last month. Where do you look for Fabric user activity?",
    ["Audit log search in Microsoft Purview", "Monitoring hub", "Spark history server", "Deployment history"], 0,
    "Fabric activities are recorded in the unified audit log, searchable from Microsoft Purview."),
  q(7011, "Security & Governance", "advanced",
    "Workspace Viewers must read only the 'Sales' tables of a lakehouse, and the restriction must apply in Spark, the SQL analytics endpoint and Direct Lake on OneLake. What should you configure?",
    ["OneLake security data access roles on the lakehouse", "A warehouse security policy", "Dynamic data masking", "Workspace folders"], 0,
    "OneLake security roles define which tables or folders a user can read, and they're enforced consistently across engines that read through OneLake."),
  q(7012, "Security & Governance", "intermediate",
    "A Viewer can query a lakehouse with T-SQL but gets an access error when reading the same tables from a notebook. Why?",
    [
      "Viewers have ReadData (TDS) but not ReadAll (OneLake/Spark) by default",
      "Notebooks require the Admin role",
      "The lakehouse has no SQL analytics endpoint",
      "Spark can't read Delta tables",
    ], 0,
    "By default Viewers read through the SQL endpoint only. Reading via Spark or OneLake APIs needs ReadAll or a OneLake security role."),

  // --- Implement and manage: orchestration ---
  q(7013, "Orchestration", "beginner",
    "Business analysts familiar with Power Query must build a low-code transformation that writes to a lakehouse. Which item should they use?",
    ["Dataflow Gen2", "Notebook", "Spark job definition", "KQL queryset"], 0,
    "Dataflow Gen2 provides the Power Query experience with low-code transformations and data destinations such as a lakehouse."),
  q(7014, "Orchestration", "intermediate",
    "A pipeline must start as soon as a new file is created in a OneLake folder, rather than on a fixed schedule. What should you configure?",
    ["An event-based trigger on the file-created event", "A schedule every minute", "A tumbling window in Eventstream", "A Lookup activity polling the folder"], 0,
    "Event-based triggers start pipelines in response to storage or OneLake events such as file creation."),
  q(7015, "Orchestration", "intermediate",
    "A pipeline must pass the run date to a notebook. How do you implement this?",
    [
      "Mark a cell as the parameters cell in the notebook and set base parameters in the Notebook activity",
      "Write the date to a file and read it in the notebook",
      "Use a global variable in the workspace settings",
      "Notebooks can't receive values from pipelines",
    ], 0,
    "The Notebook activity's base parameters override the variables defined in the notebook's parameters cell."),
  q(7016, "Orchestration", "intermediate",
    "A Copy activity must write to a folder like raw/2026/10/02 based on the current date. Which dynamic expression builds the path?",
    [
      "@concat('raw/', formatDateTime(utcNow(), 'yyyy/MM/dd'))",
      "=CONCAT(\"raw/\", TODAY())",
      "{{ raw / now() }}",
      "raw/$(date)",
    ], 0,
    "Pipeline expressions start with @ and use functions such as concat, utcNow and formatDateTime."),
  q(7017, "Orchestration", "advanced",
    "A master notebook must run several child notebooks in parallel with dependencies between them, reusing the same session. What should you use?",
    ["notebookutils.notebook.runMultiple", "A ForEach activity with Wait", "%run for each child notebook in sequence", "A Spark job definition per notebook"], 0,
    "runMultiple runs a set of notebooks, optionally as a DAG with dependencies, concurrently in the current session."),

  // --- Ingest and transform: loading patterns ---
  q(7018, "Loading Patterns", "intermediate",
    "A source table has a reliable LastModified column. How do you design an incremental load?",
    [
      "Store a watermark of the last loaded LastModified value and load only rows above it",
      "Reload the full table every run",
      "Load rows where LastModified is null",
      "Compare row counts between source and target",
    ], 0,
    "A high-watermark pattern keeps the last processed value and extracts only newer changes on the next run."),
  q(7019, "Loading Patterns", "beginner",
    "New and changed customer rows must be applied to a Delta table in one atomic operation (update existing, insert new). What should you use?",
    ["MERGE INTO", "INSERT OVERWRITE", "CREATE TABLE AS SELECT", "VACUUM"], 0,
    "MERGE performs upserts on Delta tables with WHEN MATCHED and WHEN NOT MATCHED clauses in a single transaction."),
  q(7020, "Loading Patterns", "advanced",
    "Sales facts arrive before the corresponding new customer exists in the dimension. How should you handle these late-arriving dimension members?",
    [
      "Insert an inferred (placeholder) member and update its attributes when the real record arrives",
      "Discard the facts",
      "Store the facts without a customer key forever",
      "Delay all fact loads by a week",
    ], 0,
    "Inferred members let facts load with a valid surrogate key; the dimension row is completed when the source data arrives."),

  // --- Ingest and transform: batch ---
  q(7021, "Batch Ingestion & Transformation", "intermediate",
    "You delete a OneLake shortcut that points to an ADLS Gen2 folder. What happens to the source data?",
    ["Nothing; only the shortcut is removed", "The source folder is deleted", "The data is moved to the lakehouse", "The source becomes read-only"], 0,
    "Deleting a shortcut removes only the reference. Deleting files inside a shortcut, however, deletes them in the target."),
  q(7022, "Batch Ingestion & Transformation", "intermediate",
    "You must transform hundreds of millions of rows with complex logic and Python libraries. Which tool fits best?",
    ["A notebook with PySpark", "Dataflow Gen2", "A KQL update policy", "A Copy activity"], 0,
    "Spark notebooks scale out large transformations and support Python libraries and complex code-first logic."),
  q(7023, "Batch Ingestion & Transformation", "beginner",
    "Which PySpark code computes total Amount per Region?",
    [
      "df.groupBy(\"Region\").agg(sum(\"Amount\").alias(\"Total\"))",
      "df.select(sum(\"Region\"))",
      "df.orderBy(\"Region\").sum()",
      "df.filter(\"Region\").agg(\"Amount\")",
    ], 0,
    "groupBy followed by agg with an aggregate function produces one row per group."),
  q(7024, "Batch Ingestion & Transformation", "intermediate",
    "You must copy 50 tables listed in a control table, without building 50 Copy activities. What's the usual pattern?",
    ["Lookup activity + ForEach + parameterized Copy activity", "50 separate pipelines", "One Copy activity with a wildcard on table names", "A Dataflow Gen2 per table"], 0,
    "A metadata-driven pipeline reads the table list with Lookup, then iterates with ForEach and a parameterized Copy activity."),
  q(7025, "Batch Ingestion & Transformation", "intermediate",
    "A KQL table receives raw JSON. Each ingested batch must automatically be parsed into a structured target table. What should you use?",
    ["An update policy", "A materialized view over the JSON table", "A OneLake shortcut", "A scheduled notebook"], 0,
    "An update policy runs a KQL function on newly ingested data and writes the result to a target table at ingestion time."),

  // --- Ingest and transform: streaming ---
  q(7026, "Streaming", "beginner",
    "Events from Azure Event Hubs must be filtered with no code and routed to both an Eventhouse and a lakehouse. What should you use?",
    ["Eventstream", "Spark structured streaming", "A Copy job", "Dataflow Gen2"], 0,
    "Eventstream captures, transforms and routes streaming events to several destinations with a no-code editor."),
  q(7027, "Streaming", "intermediate",
    "A Spark structured streaming job writes to a Delta table and must resume where it stopped after a restart. What must you set?",
    ["A checkpointLocation option", "trigger(once=True) only", "mergeSchema", "A watermark of 0 seconds"], 0,
    "The checkpoint stores offsets and state so the query restarts from where it left off with exactly-once guarantees to Delta."),
  q(7028, "Streaming", "beginner",
    "You need the event count for each fixed, non-overlapping 1-minute interval. Which window type should you use?",
    ["Tumbling", "Hopping", "Sliding", "Session"], 0,
    "Tumbling windows are fixed-size and don't overlap; hopping windows overlap, and session windows depend on gaps in activity."),
  q(7029, "Streaming", "intermediate",
    "Real-time dashboards query recent streaming data every few seconds and need the lowest latency. Data isn't stored anywhere else yet. What should you choose?",
    ["Ingest into a native Eventhouse table", "Create a standard OneLake shortcut", "Store it as CSV in lakehouse Files", "Use a semantic model in Import mode"], 0,
    "Native Eventhouse tables are indexed and cached for fast queries. Shortcuts suit data already stored in OneLake that you don't want to duplicate."),
  q(7030, "Streaming", "advanced",
    "Historical Delta data stays in a lakehouse, but KQL queries over its OneLake shortcut are too slow. You don't want to build ingestion pipelines. What should you do?",
    [
      "Enable query acceleration on the shortcut and set the caching period",
      "Create a materialized view on the shortcut",
      "Add an update policy to the shortcut",
      "Convert the shortcut to an internal table with .rename",
    ], 0,
    "Query acceleration caches and indexes the external Delta data for near-native performance. Materialized views and update policies aren't supported on accelerated shortcuts."),
  q(7031, "Streaming", "intermediate",
    "Most Eventhouse queries target the last 30 days of a table, and they read slowly from cold storage. What should you adjust?",
    ["The table's caching (hot cache) policy to 30 days", "The retention policy to 30 days", "The ingestion batching policy", "The workspace Spark pool"], 0,
    "The caching policy keeps the most recent data on hot SSD/memory. Retention controls how long data is kept at all."),

  // --- Monitor and optimize: monitoring ---
  q(7032, "Monitoring", "beginner",
    "Where can you see the run history and status of pipelines, notebooks and dataflows across workspaces in one place?",
    ["Monitoring hub", "OneLake catalog", "Admin portal tenant settings", "Lineage view"], 0,
    "The Monitoring hub centralizes activity runs for Fabric items you have access to, with filtering and details."),
  q(7033, "Monitoring", "intermediate",
    "You need to identify which items consume the most capacity units (CU) and whether the capacity is throttled. What should you use?",
    ["Microsoft Fabric Capacity Metrics app", "Monitoring hub", "Spark history server", "Performance analyzer"], 0,
    "The Capacity Metrics app reports CU consumption by item and operation, plus throttling and overload."),
  q(7034, "Monitoring", "intermediate",
    "The data team must be alerted in Teams when an event metric crosses a threshold or a job fails. Which Fabric feature is designed for this?",
    ["Activator", "Deployment pipelines", "OneLake catalog", "Domains"], 0,
    "Activator monitors data and events and triggers actions such as Teams or email notifications when conditions are met."),

  // --- Monitor and optimize: errors ---
  q(7035, "Error Resolution", "beginner",
    "A Copy activity sometimes fails because of transient network errors, then succeeds when rerun manually. What should you configure?",
    ["The activity's retry count and retry interval", "A larger capacity", "A new gateway", "Fault tolerance to skip all rows"], 0,
    "Activity retry settings automatically rerun the activity after transient failures."),
  q(7036, "Error Resolution", "intermediate",
    "A notebook appending to a Delta table fails because the source added a new column. You want the table schema to evolve. What should you do?",
    ["Write with option(\"mergeSchema\", \"true\")", "Run VACUUM first", "Disable V-Order", "Use overwriteSchema on every append"], 0,
    "mergeSchema adds new columns to the Delta table schema during an append; overwriteSchema replaces the whole schema and is meant for overwrites."),
  q(7037, "Error Resolution", "beginner",
    "A shortcut to ADLS Gen2 started returning access errors right after the storage account key was rotated. What should you do?",
    ["Update the credentials of the connection used by the shortcut", "Recreate the lakehouse", "Run OPTIMIZE", "Change the workspace capacity"], 0,
    "Shortcuts authenticate through a cloud connection; after a key rotation, update the connection credentials."),
  q(7038, "Error Resolution", "intermediate",
    "Data stops appearing in an Eventhouse table and you suspect ingestion errors. Which command lists them?",
    [".show ingestion failures", ".show tables", ".show cluster", "| take 10"], 0,
    ".show ingestion failures returns failed ingestion operations with error details."),

  // --- Monitor and optimize: performance ---
  q(7039, "Performance Optimization", "beginner",
    "A Delta table built by frequent small appends now has thousands of small Parquet files and slow reads. What should you run?",
    ["OPTIMIZE (bin compaction), optionally with V-Order", "VACUUM only", "DESCRIBE HISTORY", "REFRESH TABLE"], 0,
    "OPTIMIZE compacts small files into larger ones; V-Order adds read-optimized sorting and compression."),
  q(7040, "Performance Optimization", "intermediate",
    "You run VACUUM on a Delta table without specifying a retention period. Which files are removed?",
    [
      "Unreferenced files older than the default 7 days",
      "All files older than 24 hours",
      "Every file not in the latest version, immediately",
      "Only files in the _delta_log folder",
    ], 0,
    "VACUUM uses a default retention of 7 days (168 hours). Shorter values are rejected unless the retention duration check is disabled."),
  q(7041, "Performance Optimization", "advanced",
    "Queries frequently filter a large Delta table on a high-cardinality DeviceId column. Which optimization improves data skipping?",
    ["OPTIMIZE ... ZORDER BY (DeviceId)", "Partition by DeviceId", "VACUUM RETAIN 0 HOURS", "Disable V-Order"], 0,
    "Z-Ordering colocates related values in the same files so file statistics skip more data. Partitioning on high-cardinality columns creates too many small partitions."),
  q(7042, "Performance Optimization", "intermediate",
    "After a large load, a warehouse query uses a poor plan because column statistics are outdated. What should you do?",
    ["Run UPDATE STATISTICS on the affected table", "Create a clustered index", "Run VACUUM", "Restart the capacity"], 0,
    "The query optimizer relies on statistics; updating them after major data changes helps it choose better plans. Fabric warehouses don't use user-defined indexes."),
  q(7043, "Performance Optimization", "intermediate",
    "A Spark join between a large fact DataFrame and a small dimension DataFrame causes a heavy shuffle. What should you try?",
    ["A broadcast join of the small DataFrame", "Repartition both to 1 partition", "Convert both to pandas", "Disable adaptive query execution"], 0,
    "Broadcasting the small table sends it to every executor, so the large table doesn't need to be shuffled."),
  q(7044, "Performance Optimization", "intermediate",
    "A pipeline copies many tables one after another and takes too long. The source can handle more load. What should you change?",
    ["Run the ForEach activity in parallel (not sequential) with a suitable batch count", "Add Wait activities between copies", "Move all tables into one Copy activity source", "Reduce the capacity size"], 0,
    "Turning off the ForEach Sequential setting and setting a batch count runs several Copy activities concurrently."),
];

// ─── Utility Functions ──────────────────────────────────────────────────────

export type ExamCertification = "DP-600" | "DP-700";

export interface ExamBank {
  certification: ExamCertification;
  totalQuestions: number;
  questions: QuizQuestion[];
}

/**
 * Get all exam questions for a given certification.
 */
export function getExamQuestions(certification: ExamCertification): QuizQuestion[] {
  return certification === "DP-600" ? DP600_EXAM : DP700_EXAM;
}

/**
 * Get a random subset of exam questions for a quiz session.
 * Optionally filter by topic (source_hint).
 */
export function getRandomExamQuestions(
  certification: ExamCertification,
  count: number,
  topic?: string
): QuizQuestion[] {
  let pool = getExamQuestions(certification);

  if (topic && topic !== "all") {
    pool = pool.filter((q) => q.source_hint === topic);
  }

  return shuffle(pool).slice(0, Math.min(count, pool.length)).map(shuffleOptions);
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function shuffleOptions(question: QuizQuestion): QuizQuestion {
  const order = shuffle(question.options.map((_, i) => i));
  const newIndex = (oldIndex: number) => order.indexOf(oldIndex);
  return {
    ...question,
    options: order.map((i) => question.options[i]),
    correct_index: Array.isArray(question.correct_index)
      ? question.correct_index.map(newIndex)
      : newIndex(question.correct_index),
  };
}

type Label = { en: string; fr: string };

export interface ExamTopicGroup {
  label: Label;
  weight: string;
  topics: { key: string; label: Label }[];
}

// Ordered like the official study guides (skills measured as of October 19, 2026).
const TOPIC_GROUPS: Record<ExamCertification, ExamTopicGroup[]> = {
  "DP-600": [
    {
      label: { en: "Maintain a data analytics solution", fr: "Gérer une solution d'analytique des données" },
      weight: "25–30 %",
      topics: [
        { key: "Security & Governance", label: { en: "Security & Governance", fr: "Sécurité et gouvernance" } },
        { key: "Lifecycle & CI/CD", label: { en: "Lifecycle & CI/CD", fr: "Cycle de vie et CI/CD" } },
      ],
    },
    {
      label: { en: "Prepare data", fr: "Préparer les données" },
      weight: "45–50 %",
      topics: [
        { key: "Get Data", label: { en: "Get Data", fr: "Obtenir les données" } },
        { key: "Transform Data", label: { en: "Transform Data", fr: "Transformer les données" } },
        { key: "Query & Analyze", label: { en: "Query & Analyze", fr: "Interroger et analyser" } },
      ],
    },
    {
      label: { en: "Implement and manage semantic models", fr: "Implémenter et gérer des modèles sémantiques" },
      weight: "25–30 %",
      topics: [
        { key: "Semantic Model Design", label: { en: "Semantic Model Design", fr: "Conception des modèles sémantiques" } },
        { key: "Semantic Model Optimization", label: { en: "Semantic Model Optimization", fr: "Optimisation des modèles sémantiques" } },
      ],
    },
  ],
  "DP-700": [
    {
      label: { en: "Implement and manage an analytics solution", fr: "Implémenter et gérer une solution d'analytique" },
      weight: "30–35 %",
      topics: [
        { key: "Workspace Settings", label: { en: "Workspace Settings", fr: "Paramètres de l'espace de travail" } },
        { key: "Lifecycle Management", label: { en: "Lifecycle Management", fr: "Gestion du cycle de vie" } },
        { key: "Security & Governance", label: { en: "Security & Governance", fr: "Sécurité et gouvernance" } },
        { key: "Orchestration", label: { en: "Orchestration", fr: "Orchestration" } },
      ],
    },
    {
      label: { en: "Ingest and transform data", fr: "Ingérer et transformer des données" },
      weight: "30–35 %",
      topics: [
        { key: "Loading Patterns", label: { en: "Loading Patterns", fr: "Modèles de chargement" } },
        { key: "Batch Ingestion & Transformation", label: { en: "Batch Ingestion & Transformation", fr: "Ingestion et transformation batch" } },
        { key: "Streaming", label: { en: "Streaming Data", fr: "Données en streaming" } },
      ],
    },
    {
      label: { en: "Monitor and optimize an analytics solution", fr: "Superviser et optimiser une solution d'analytique" },
      weight: "30–35 %",
      topics: [
        { key: "Monitoring", label: { en: "Monitoring", fr: "Supervision" } },
        { key: "Error Resolution", label: { en: "Error Resolution", fr: "Résolution des erreurs" } },
        { key: "Performance Optimization", label: { en: "Performance Optimization", fr: "Optimisation des performances" } },
      ],
    },
  ],
};

export function getExamTopicGroups(certification: ExamCertification): ExamTopicGroup[] {
  return TOPIC_GROUPS[certification];
}

/** Localized label for a question's source_hint; AI-generated hints fall back to their raw text. */
export function getTopicLabel(sourceHint: string, language: "en" | "fr"): string {
  for (const groups of Object.values(TOPIC_GROUPS)) {
    for (const group of groups) {
      const topic = group.topics.find((t) => t.key === sourceHint);
      if (topic) return topic.label[language];
    }
  }
  return sourceHint;
}

/**
 * Get exam bank summary info.
 */
export function getExamBankInfo(certification: ExamCertification): ExamBank {
  const questions = getExamQuestions(certification);
  return {
    certification,
    totalQuestions: questions.length,
    questions,
  };
}
