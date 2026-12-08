#!/usr/bin/env ruby
require '../build_lib'

def run
  ['jasmine.css', 'jasmine.js', 'jasmine-html.js', 'boot.js'
      ].each do |jasmine_file|
    sys "cp node_modules/jasmine-core/lib/jasmine-core/#{jasmine_file} " +
        "lib/#{jasmine_file}"
  end
  sys! "node build.js all"
end

run()
