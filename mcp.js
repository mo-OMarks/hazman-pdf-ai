require("dotenv").config();
const { runAgent } = require("./agent");

module.exports = {
  default: {
    metadata: {
      name: "bedrock-kb-agent",
      description: "Answers questions using AWS Bedrock Knowledge Base",
    },
    run: async ({ input }) => {
      const question = input?.question ?? input;
      const answer = await runAgent(question);
      return { output: answer };
    },
  },
};
