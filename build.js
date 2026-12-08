#!/usr/bin/env node
// AgentBase is Free Software, available under GPL v3 or any later version.
// AgentBase (c) 2014, Wybo Wiersma.
//
// Builds the library. Replaces the old Gulp 3 build, which no longer runs on
// current Node versions. Usage:
//
//   node build.js build   # src/ and spec/ into lib/ (.coffee, .js, .min.js),
//                         # and the browser compiler into tools/
//   node build.js docs    # API docs into doc/ (codo)
//   node build.js all     # build and docs
//   node build.js watch   # build, then rebuild when src/ or spec/ change
//
// Uses CoffeeScript 2, which compiles classes to ES6 classes. Models that
// subclass the library's classes must then be compiled with CoffeeScript 2
// too (agentbase.org picks the compiler by library version).

'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const coffee = require('coffeescript');
const UglifyJS = require('uglify-js');

const root = __dirname;
const libDir = path.join(root, 'lib');

// Files that need to come first, the rest follows in alphabetical order
const bundles = {
  agentbase: {
    dir: 'src',
    first: ['util', 'util_array', 'array', 'util_shapes', 'color',
      'util_color', 'set', 'breed_set'].map((name) => name + '.coffee'),
  },
  spec: {
    dir: 'spec',
    first: ['shared.coffee'],
  },
};

function sourceFiles(bundle) {
  const dir = path.join(root, bundle.dir);
  const rest = fs.readdirSync(dir)
    .filter((file) => file.endsWith('.coffee') && !bundle.first.includes(file))
    .sort();
  return bundle.first.concat(rest).map((file) => path.join(dir, file));
}

function buildBundle(name) {
  const bundle = bundles[name];
  const source = sourceFiles(bundle)
    .map((file) => fs.readFileSync(file, 'utf8'))
    .join('\n');

  let js;
  try {
    js = coffee.compile(source);
  } catch (error) {
    // Concatenated source, so report the line in lib/<name>.coffee
    const line = error.location ? ` (lib/${name}.coffee line ${error.location.first_line + 1})` : '';
    throw new Error(`Compiling ${name} failed${line}: ${error.message}`);
  }

  const minified = UglifyJS.minify(js);
  if (minified.error) {
    throw new Error(`Minifying ${name} failed: ${minified.error.message}`);
  }

  fs.mkdirSync(libDir, { recursive: true });
  fs.writeFileSync(path.join(libDir, name + '.coffee'), source); // used by specs
  fs.writeFileSync(path.join(libDir, name + '.js'), js);
  fs.writeFileSync(path.join(libDir, name + '.min.js'), minified.code);
  console.log(`Built lib/${name}.coffee, .js and .min.js`);
}

// The in-browser compiler for the example models in models/ and for
// agentbase.org, kept the same version as the one compiling the library
function copyBrowserCompiler() {
  const compiler = path.join(path.dirname(require.resolve('coffeescript/package.json')),
    'lib', 'coffeescript-browser-compiler-legacy', 'coffeescript.js');
  fs.copyFileSync(compiler, path.join(root, 'tools', 'coffee-script.js'));
  console.log(`Copied CoffeeScript ${coffee.VERSION} browser compiler to tools/coffee-script.js`);
}

function build() {
  Object.keys(bundles).forEach(buildBundle);
  copyBrowserCompiler();
}

function docs() {
  const codo = path.join(root, 'node_modules', 'codo', 'bin', 'codo');
  execFileSync(process.execPath, [codo, 'src'], { cwd: root, stdio: 'inherit' });
}

function watch() {
  build();
  Object.entries(bundles).forEach(([name, bundle]) => {
    let timer = null;
    fs.watch(path.join(root, bundle.dir), (event, file) => {
      if (!file || !file.endsWith('.coffee')) return;
      clearTimeout(timer); // editors often write a file in several steps
      timer = setTimeout(() => {
        try {
          buildBundle(name);
        } catch (error) {
          console.error(error.message);
        }
      }, 100);
    });
  });
  console.log('Watching src/ and spec/ for changes');
}

const tasks = {
  build,
  docs,
  all: () => { build(); docs(); },
  watch,
};

const task = process.argv[2];
if (!tasks[task]) {
  console.log('Usage: node build.js <task>\nTasks: ' + Object.keys(tasks).join(', '));
  process.exit(task ? 1 : 0);
}
try {
  tasks[task]();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
