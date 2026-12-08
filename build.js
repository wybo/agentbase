#!/usr/bin/env node
// AgentBase is Free Software, available under GPL v3 or any later version.
// AgentBase (c) 2014, Wybo Wiersma.
//
// Builds the library. Replaces the old Gulp 3 build, which no longer runs on
// current Node versions. Usage:
//
//   node build.js build   # src/ and spec/ into lib/ (.coffee, .js, .min.js)
//   node build.js docs    # API docs into doc/ (codo)
//   node build.js all     # build and docs
//   node build.js watch   # build, then rebuild when src/ or spec/ change
//
// Uses CoffeeScript 1.x on purpose: models are compiled in the browser by
// CoffeeScript 1.x and subclass the library's classes, which would break if
// those were compiled to ES6 classes by CoffeeScript 2.

'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const coffee = require('coffee-script');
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

function build() {
  Object.keys(bundles).forEach(buildBundle);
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
