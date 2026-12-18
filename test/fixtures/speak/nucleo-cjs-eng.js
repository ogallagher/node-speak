'use strict';
// A js-eng module that a js-spa module requires, and that requires one.

const { readFileSync } = require('fs');
const persona = require('./persona.js');

module.exports = { zeta: 2, leeSinc: readFileSync, persona };
