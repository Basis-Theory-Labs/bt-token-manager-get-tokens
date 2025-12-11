const commonjs = require('@rollup/plugin-commonjs');
const { nodeResolve } = require('@rollup/plugin-node-resolve');

module.exports = [
  {
    input: 'index.js',
    output: {
      file: 'dist/index.js',
      format: 'cjs',
      sourcemap: true,
    },
    plugins: [
      commonjs(),
      nodeResolve({ preferBuiltins: true })
    ],
    external: ['fs', 'crypto'] // Keep Node.js built-ins external
  },
  {
    input: 'post.js',
    output: {
      file: 'dist/post.js',
      format: 'cjs',
      sourcemap: true,
    },
    plugins: [
      commonjs(),
      nodeResolve({ preferBuiltins: true })
    ],
    external: ['fs', 'crypto'] // Keep Node.js built-ins external
  }
];

