# Chat with your data

Build a small company knowledge base, connect a language model to it, and ask it questions. It takes about 15 minutes, and you can reuse the same steps for your own data.

## How it works

1. You ask a question on the **Chat** page.
2. Typesense finds the documents whose **meaning** is closest to it, using an *embedding model*.
3. It gives those documents to a *conversation model*, which writes the answer from them.

The two models do separate jobs and don't have to come from the same provider.

## Before you start

- A server running **Typesense v30 or newer**.
- Access to a language model for the answers, for example an OpenAI API key. The dashboard supports OpenAI, Azure, Cloudflare, Google, and any server that works like OpenAI's API through vLLM.

The embedding model can be free: this guide uses one that runs on your own Typesense server.

## Step 1: Create the collection

Open **Collections**, choose **Create New Collection**, and name it `company_docs`.

Use **Add Field** to create these fields, in this order. Leave every other setting as it is.

| Name | Field Type | Notes |
| --- | --- | --- |
| `category` | `string` | Turn on **Facet** to filter by it on the Query page |
| `updated_at` | `string` | Lets the model tell newer documents from older ones |
| `text` | `string` | The content your questions are answered from |
| `embedding` | `float[]` | Needs an embedding model, see below |

You don't need an `id` field. Typesense adds it by itself.

### Choose the embedding model

While adding `embedding`, open **Advanced Field Configuration** and find **Auto Embedding Field**:

1. Under **Embed From**, select `text`. It's only listed once you have added the `text` field.
2. Under **Model Provider**, pick the provider you want.
3. Fill in the model.

You can use any of these:

| Model Provider | Example model | You need |
| --- | --- | --- |
| **Built-in Models** | `ts/all-MiniLM-L12-v2` | Nothing, it runs on your server |
| **OpenAI** | `openai/text-embedding-3-small` | An OpenAI API key |
| **OpenAI Compatible** | `openai/your-model-name` | The URL of your server, and its API key |
| **Azure OpenAI**, **Google Palm**, **GCP Vertex AI** | Depends on your account | Your credentials |

**To follow along, choose Built-in Models and `ts/all-MiniLM-L12-v2`.** It's meant for English. For other languages, pick one of the `multilingual` models.

Leave **Number of Dimensions** empty, because Typesense gets it from the model.

Then choose **Create** to add the field, and **Create Collection** to save. With a built-in model this can take a few minutes the first time, while Typesense downloads it.

> **Choose with care.** Changing the embedding model later means embedding every document again. The conversation model can be changed at any time.

## Step 2: Add the sample documents

Open the `company_docs` collection, go to **Add doc**, replace the text in the editor with this, and choose **Import Documents**.

```json
[
  {
    "id": "doc_01",
    "category": "HR Policy",
    "updated_at": "2025-01-10",
    "text": "NexusCloud Remote Work Policy: Full-time employees are permitted to work remotely up to 3 days per week. Tuesdays and Thursdays are designated as mandatory in-office collaboration days at the Nairobi or London hubs. Exceptions require written approval from a Department VP."
  },
  {
    "id": "doc_02",
    "category": "HR Policy",
    "updated_at": "2026-02-15",
    "text": "Policy Update (Effective March 2026): NexusCloud is transitioning to a Remote-First model. Mandatory in-office days on Tuesdays and Thursdays are abolished. Employees may now work remotely 5 days a week, though optional co-working stipends of $150/month are available."
  },
  {
    "id": "doc_03",
    "category": "IT & Security",
    "updated_at": "2025-11-04",
    "text": "Production Database Access: Engineers must never connect directly to the primary PostgreSQL cluster using static credentials. All read-only queries must be routed through the PgBouncer replica pool on port 6432 using short-lived IAM tokens valid for 15 minutes."
  },
  {
    "id": "doc_04",
    "category": "Expense & Travel",
    "updated_at": "2025-08-20",
    "text": "Hardware & Home Office Stipend: New hires receive a one-time allowance of $1,200 to purchase monitors, ergonomic chairs, or standing desks. Laptops are provisioned separately by IT and do not count toward this budget. Receipts must be submitted via Expensify within 30 days."
  },
  {
    "id": "doc_05",
    "category": "Product Specs",
    "updated_at": "2026-01-12",
    "text": "NexusDB Vector Engine v2.4: Supports HNSW and IVFFlat indexing with up to 4,096 dimensions. Cosine similarity is the default distance metric. Maximum batch upsert size is 500 vectors per API request, with a rate limit of 60 requests per minute on the Pro tier."
  },
  {
    "id": "doc_06",
    "category": "Distractor / Unrelated",
    "updated_at": "2025-05-01",
    "text": "Office Cafeteria Menu: Every Friday, the 4th-floor kitchen serves nyama choma, ugali, and sukuma wiki starting at 12:30 PM. Vegan options including lentil stew are available upon request before 10:00 AM."
  }
]
```

These are the internal documents of a made-up company, NexusCloud. Two of them contradict each other on purpose, and one has nothing to do with the rest. You'll see why in step 5.

On the **Query** page you should now see 6 documents. The embeddings are hidden there, because they are only long lists of numbers.

## Step 3: Create a conversation model

Open **Chat** and choose **Create a conversation model**. If you already have one, choose **New** in the settings instead.

| Field | Value |
| --- | --- |
| **Model Provider** | The provider of your language model |
| **Id** | A name of your choice, such as `company-assistant` |
| **Model Name** | The provider, a slash, and the model, such as `openai/gpt-4o-mini` |
| **Api Key** | Your key for that provider |
| **System Prompt** | See below |
| **MaxBytes** | `16384`. The most data sent to the model for one question |
| **TTL** | Empty. Conversations are then deleted after 24 hours |
| **History Collection** | Choose **Create one**. Typesense stores your conversations in it |

The system prompt tells the model how to behave. This one suits the sample data:

```text
You are an assistant for NexusCloud employees. Answer only from the data you are given. If documents contradict each other, trust the one with the newest updated_at and mention what changed. If the data doesn't contain the answer, say so instead of guessing.
```

Typesense contacts the provider when you save, so a wrong key or model name shows an error right away.

## Step 4: Ask your first question

On the **Chat** page, check the **Settings** tab:

- **Conversation model** is the one you just created.
- **Collection** is `company_docs`. Select it if another one is shown.
- **Search in** has `embedding (meaning)` selected.

Then ask:

```text
Can I buy a standing desk and charge the company?
```

The answer should say yes, up to $1,200. No document contains the words "charge the company", so this shows that the search works by meaning.

Choose the **sources** button under the answer to see which documents it came from. `doc_04` should be first.

## Step 5: Test it properly

One good answer doesn't prove much. Each of these questions checks something different. Choose **New chat** before each one, so that earlier questions don't influence it.

| What it checks | Question | Top source | A good answer |
| --- | --- | --- | --- |
| Meaning, not words | Can I buy a standing desk and charge the company? | `doc_04` | Yes, up to $1,200 once, for new hires. Receipts are due within 30 days. |
| Contradicting documents | Do I have to come into the office on Tuesdays? | `doc_02` and `doc_01` | No. The mandatory days were abolished in March 2026. |
| Exact details | How do I run a SELECT query on prod Postgres? | `doc_03` | Through the PgBouncer replica pool on port 6432, with an IAM token valid for 15 minutes. |
| Missing details | What is the rate limit for the Enterprise tier in NexusDB? | `doc_05` | Only the Pro tier limit is documented, 60 requests per minute. Enterprise isn't mentioned. |
| Unrelated questions | How do I reset my Slack password? | None that fits | The documents don't cover this. |

The last two matter most. A model that invents an Enterprise limit or a Slack procedure will do the same with your real data.

### Read the distances

The **Inspector** shows a **distance** for every source. Lower means closer. With `ts/all-MiniLM-L12-v2`, the best source for the first four questions is between about 0.45 and 0.63, while nothing is closer than about 0.88 to the Slack question.

Vector search always returns the nearest documents, even when none of them fit. To leave out poor matches, open **Filters, fields and vectors** in the settings and enter this as the **Vector query**:

```text
embedding:([], distance_threshold: 0.8)
```

The Slack question then finds nothing, and the model has nothing to guess from. Every embedding model has its own range of distances, so check yours in the Inspector before choosing a number.

## When something goes wrong

| What you see | What to do |
| --- | --- |
| The answer is wrong, and the right document isn't in the sources | It's a search problem. Raise **Documents to answer from**, or try another embedding model. |
| The answer is wrong, but the right document is in the sources | It's a model problem. Choose **Edit prompt & model** and improve the system prompt, or use a stronger model. |
| "The search found nothing" | Check that `embedding` is selected under **Search in**, and that no filter or distance threshold is too strict. |
| The answer never arrives | Choose **Stop** and check the model's API key and quota. Typesense v30 doesn't always report errors from OpenAI. |
| A streamed answer stops halfway | Turn off **Stream answers**. |
| An old conversation can't be continued | Its messages have expired, or it was started with another API key. Start a new chat, and raise the model's **TTL** to keep conversations longer. |

## Use your own data

Repeat the steps with your own collection, and keep these in mind:

- **Put full sentences in the field you embed.** The model can only answer from what your documents say.
- **Keep each document about one topic.** Split long pages into several documents.
- **Don't ask for totals.** The model only sees the few documents that were found, so it can't answer "How many policies do we have?".
- **Search several collections at once** with **Add a collection** in the settings.
- **Use the JSON tab** to set any other Typesense search parameter.
