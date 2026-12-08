#!/usr/bin/env ruby
require '../build_lib'

def run
  sys "git push origin master"
  # Docs
  sys "rsync -a --delete --exclude '.git' " +
      "doc/ wybo@logilogi.org:/var/www/agentbase-doc/public"
  # Spec
  sys "rsync -a " +
      "spec.html wybo@logilogi.org:/var/www/agentbase-lib/public/spec.html"
  sys "rsync -a --delete --exclude '.git' " +
      "lib/ wybo@logilogi.org:/var/www/agentbase-lib/public/lib"
end

run()
