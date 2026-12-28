// Deterministic skill matching between a job description and what this site documents. No AI involved.
// Each entry is [name, regex source, flags]. Text is stripped of accents before matching, so patterns
// are written without them; most entries cover English and French wording.
const VOCAB = [
  // Programming
  ['Python', 'python'],
  ['R', "(?<![&'’.\\-])R(?!\\s*&|['’]|\\s+and\\s+D\\b)", ''],
  ['SQL', 'sql'],
  // "SAS" is also a French company form, so it only counts inside a list or after a linking word.
  ['SAS', '(?<=(?:^|[,/(•*:;\\-]|\\b(?:en|avec|with|in|using|and|et|or|ou|de|from|legacy|logiciel))\\s*)SAS(?!\\s+au\\b)|SAS\\s+(?:Viya|Base|Studio|Enterprise|programs?|scripts?)', 'm'],
  ['Java', 'java'],
  ['JavaScript', 'javascript'],
  ['TypeScript', 'typescript'],
  ['C/C++', 'c\\+\\+|c/c\\+\\+'],
  ['C#', 'c#'],
  ['PHP', 'php'],
  ['Scala', 'scala'],
  ['Go', 'golang'],
  ['Rust', 'Rust', ''],
  ['Julia', 'Julia', ''],
  ['MATLAB', 'matlab'],
  ['Bash / shell', 'bash|shell scripts?|shell scripting'],
  // Machine learning
  ['Machine learning', 'machine[ -]learning|ML|apprentissage (?:automatique|statistique)|tabular ml'],
  ['Deep learning', 'deep[ -]learning|apprentissage profond|neural networks?|reseaux? de neurones'],
  ['PyTorch', 'pytorch'],
  ['TensorFlow / Keras', 'tensorflow|keras'],
  ['JAX', 'JAX', ''],
  ['scikit-learn', 'scikit[ -]?learn|sklearn'],
  ['Gradient boosting', 'xgboost|lightgbm|catboost|gradient boosting'],
  ['pandas', 'pandas'],
  ['Statistics', 'statistics|statistical (?:model(?:l?ing|s)?|analys[ei]s|tests?|study|methods?|inference)|statistiques?|hypothesis testing|tests? d.hypotheses?'],
  ['Clustering', 'clustering|(?:customer|client|market) segmentation|segmentation (?:client|clientele)'],
  ['Anomaly detection', 'anomaly[ -]detection|detection d.anomalies|outlier detection'],
  ['Feature engineering', 'feature engineering'],
  ['Time series', 'time[ -]series|series? temporelles?|forecasting'],
  ['Computer vision', 'computer vision|vision par ordinateur|image processing|traitement d.images?'],
  ['Reinforcement learning', 'reinforcement learning|apprentissage par renforcement'],
  ['Recommender systems', 'recommender systems?|recommendation (?:systems?|engines?)|systemes? de recommandation'],
  ['Graph ML', 'graph (?:ml|mining|neural networks?|machine learning)|GNN|GCN|networkx'],
  ['Explainable AI', 'XAI|explainab(?:le|ility)|explicabilite|interpretab(?:le|ility)|interpretabilite|SHAP'],
  ['A/B testing', 'a/b[ -]test(?:s|ing)?'],
  ['Data quality', 'data quality|qualite des donnees'],
  // LLMs and NLP
  ['LLMs', 'llms?|large language models?|grands? modeles? de langage'],
  ['Generative AI', 'generative ai|gen ?ai|ia generative|diffusion models?|stable diffusion'],
  ['RAG', 'rag|retrieval[ -]augmented generation'],
  ['LLM fine-tuning', 'fine[ -]?tun(?:e|ed|ing)|q?lora|peft'],
  ['NLP', 'nlp|natural language processing|traitement (?:automatique )?du langage(?: naturel)?|TALN?'],
  ['LangChain', 'langchain'],
  ['LlamaIndex', 'llama[ -]?index'],
  ['LangGraph', 'langgraph'],
  ['AI agents', 'ai agents?|agents? ia|agentic|agentique|multi[ -]agents?|llm agents?'],
  ['Prompt engineering', 'prompt engineering|prompting'],
  ['Hugging Face / Transformers', 'hugging ?face|transformers?|transformer-based'],
  ['Vector databases', 'vector (?:databases?|stores?|db)|bases? (?:de donnees )?vectorielles?|faiss|qdrant|pinecone|chroma(?:db)?|weaviate|pgvector'],
  ['Knowledge graphs', 'knowledge graphs?|graphes? de connaissances?|graphrag'],
  ['Neo4j', 'neo4j'],
  ['Speech processing', 'speech[ -]to[ -]text|speech recognition|reconnaissance vocale|ASR|TTS'],
  // MLOps and engineering
  ['MLOps', 'mlops|ml ops'],
  ['Docker', 'docker|containeri[sz]ation|conteneurisation'],
  ['Kubernetes', 'kubernetes|k8s'],
  ['MLflow', 'mlflow'],
  ['CI/CD', 'ci ?/ ?cd|continuous integration|integration continue|jenkins|github actions|gitlab[ -]ci'],
  ['FastAPI / Flask', 'fastapi|flask'],
  ['REST APIs', 'rest(?:ful)? apis?|apis? rest'],
  ['Git', 'git|github|gitlab'],
  ['Linux', 'linux|unix'],
  ['Terraform', 'terraform|infrastructure as code'],
  ['React', 'React(?:\\.?js)?', ''],
  ['Agile', 'agile|scrum'],
  // Cloud
  ['AWS', 'aws|amazon web services'],
  ['SageMaker / Bedrock', 'sagemaker|bedrock'],
  ['Azure', 'azure'],
  ['Google Cloud', 'gcp|google cloud(?: platform)?|vertex ai|bigquery'],
  // Data engineering and BI
  ['Spark', 'spark|pyspark'],
  ['Hadoop', 'hadoop|hdfs|hive'],
  ['Kafka', 'kafka'],
  ['Airflow', 'airflow'],
  ['dbt', 'dbt'],
  ['Snowflake', 'snowflake'],
  ['Databricks', 'databricks'],
  ['ETL / data pipelines', 'etl|elt|data pipelines?|pipelines? de donnees'],
  ['PostgreSQL / MySQL', 'postgres(?:ql)?|mysql'],
  ['Oracle', 'oracle'],
  ['NoSQL', 'nosql|mongodb|cassandra|elastic ?search'],
  ['Power BI', 'power ?bi'],
  ['Tableau', 'Tableau(?! de bord)', ''],
  ['Looker', 'looker'],
  ['Excel', 'Excel', ''],
  ['Streamlit', 'streamlit'],
  ['GIS', 'GIS|SIG|QGIS|[Gg]eo[Pp]andas|[Gg]eospatial', ''],
  // Spoken languages
  ['French', 'french(?!\\s+(?:company|startup|start-up|market|office|team|bank|leader|group|subsidiary|tech|law))|francais'],
  ['English', 'english|anglais'],
  ['German', 'german|allemand'],
  ['Spanish', 'spanish|espagnol'],
  ['Italian', 'italian|italien'],
  ['Dutch', 'dutch|neerlandais'],
  ['Arabic', 'arabic|arabe'],
];

const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const RULES = VOCAB.map(([name, source, flags = 'i']) => ({
  name, re: new RegExp(`(?<![A-Za-z0-9])(?:${source})(?![A-Za-z0-9+#])`, flags),
}));

/** Names of the known skills mentioned in a text, in vocabulary order. */
export function findSkills(text) {
  const t = plain(text);
  return RULES.filter((r) => r.re.test(t)).map((r) => r.name);
}

/** Where each skill is documented on the site: { skill: [{ where, kind }] }. Runs at build time. */
export function buildEvidence({ profile, projects, experience, certifications, awards }) {
  const ev = {};
  const scan = (text, where, kind) => findSkills(text).forEach((n) => (ev[n] ??= []).push({ where, kind }));
  projects.forEach((p) => scan([p.title, p.pitch, ...p.tags, ...p.stack, ...p.did].join(' , '), p.short + (p.status ? `, ${p.status.toLowerCase()}` : ''), 'project'));
  experience.forEach((x) => scan([x.summary, ...x.tags].join(' , '), `${x.org} internship`, 'internship'));
  // An award whose project has its own card is already covered by that card.
  awards.filter((a) => !projects.some((p) => p.short === a.project)).forEach((a) => scan([a.summary, ...a.tags].join(' , '), `${a.project}, hackathon`, 'project'));
  certifications.forEach((c) => scan(c.title, `${c.issuer} certificate`, 'certificate'));
  certifications.filter((c) => /aws/i.test(c.issuer)).forEach((c) => scan('AWS', `${c.issuer} ${c.title} certificate`, 'certificate'));
  profile.languages.forEach((l) => scan(l, l, 'language'));
  scan([...profile.skills.flatMap((s) => s.items), ...profile.cvSkills].join(' , '), 'listed as a skill', 'listed');
  return ev;
}

/** Compare a job description with the evidence. `strong` is shown in real work, `listed` is only on the CV. */
export function matchJob(text, evidence) {
  const found = findSkills(text);
  const strong = [], listed = [], gaps = [];
  for (const name of found) {
    const ev = evidence[name];
    if (!ev) { gaps.push(name); continue; }
    const shown = ev.filter((e) => e.kind !== 'listed');
    (shown.length ? strong : listed).push({ name, where: shown.map((e) => e.where) });
  }
  return { total: found.length, strong, listed, gaps };
}
