const { runAgent } = require("./agent");

(async () => {
  const question = process.argv[2] || "What's in the compliance audit?";
  const answer = await runAgent(question);
  console.log("\n🤖 Answer:", answer);
})();
