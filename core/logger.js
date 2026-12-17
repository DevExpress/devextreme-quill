const levels = ['error', 'warn', 'log', 'info'];
let level = 'warn';

function debug(method, ...args) {
  if (levels.indexOf(method) <= levels.indexOf(level)) {
    console[method](...args); // eslint-disable-line no-console
  }
}

function namespace(ns) {
  return levels.reduce((acc, method) => {
    acc[method] = debug.bind(console, method, ns);
    return acc;
  }, {});
}

namespace.level = (newLevel) => {
  level = newLevel;
};
debug.level = namespace.level;

export default namespace;
