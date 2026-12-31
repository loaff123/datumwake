import { solve } from "./engine.mjs";
self.onmessage = ({ data }) => {
  try {
    self.postMessage({ report: solve(data) });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
