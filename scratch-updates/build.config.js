/**
 * How the editor is built: Scratch's own settings, but with current versions of the packages that end up in the page
 * people visit. The copy of Scratch in the dev container is from 2023, and some of its packages have needed fixes
 * since then.
 *
 * To update a package, change its version in package.json here, run `npm install` in this folder, then build and test.
 */
const path = require('path');

const {dependencies} = require('./package.json');

const GUI = path.join(process.env.SCRATCH_SRC_HOME, 'scratch-gui');
const {NormalModuleReplacementPlugin} = require(path.join(GUI, 'node_modules', 'webpack'));

// Scratch describes two builds. The first is the website. The second is a library for other apps, not needed here.
const [config] = require(path.join(GUI, 'webpack.config.js'));

const replacements = {
    'decode-uri-component': path.join(__dirname, 'decode-uri-component.js'),
    'domutils': path.join(__dirname, 'unused.js')
};
Object.keys(dependencies).forEach(name => {
    replacements[name] = path.join(__dirname, 'node_modules', name);
});
config.resolve.alias = Object.assign({}, config.resolve.alias, replacements);

config.plugins.push(
    new NormalModuleReplacementPlugin(/hull\.js[\\/]src[\\/]format\.js$/, path.join(__dirname, 'hull-format.js'))
);

module.exports = config;
