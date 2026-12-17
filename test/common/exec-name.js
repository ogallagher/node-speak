'use strict';

const path = require('path');

// The name of the executable under test, as it shows in the hints that it
// prints, such as "Use `nspeak --trace-warnings ...`". Upstream's is `node`;
// node-speak's is set by `product_name` in node.gyp.
const execName = path.basename(process.execPath, '.exe');

module.exports = { execName };
