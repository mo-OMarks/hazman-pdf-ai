📘 AI PDF Knowledge Base Q&A Agent (Node.js + LangGraph + AWS Bedrock)

Tech Stack
Component	Tool / Library
AI Model Runtime	AWS Bedrock (via Bedrock Agent Runtime SDK)
Agent Framework	LangGraph (@langchain/langgraph)
Vector Store	AWS Bedrock Knowledge Base
Language	Node.js (CommonJS)
Env Config	dotenv


AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-key
AWS_SECRET_ACCESS_KEY=your-secret
KB_ID=your-bedrock-knowledge-base-id

"dependencies": {
  "@aws-sdk/client-bedrock-agent-runtime": "^3.x",
  "@langchain/community": "^0.3.x",
  "@langchain/core": "^0.3.x",
  "@langchain/langgraph": "^0.4.x",
  "@langchain/openai": "^0.6.x",
  "dotenv": "^16.x"
}

1. LangGraph Agent (agent.js)
A graph is compiled with one main node: answer.

It invokes the knowledge base using queryKnowledgeBase(question).

Returns the result as answer.

2. Knowledge Base Query (kbTool.js)
Uses @aws-sdk/client-bedrock-agent-runtime.

Sends the user question to your configured AWS KB.

The KB uses its vector store + foundation model to find the best answer.

3. Main Script (index.js)
Accepts a CLI argument (your question).

Passes it to the agent.

Prints the answer.

- Use Npm test "your question" t