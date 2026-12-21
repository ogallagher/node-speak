'use strict';

// util.inspect of objects that hold custom keys. A source dialect other than
// js-eng gives a js-eng name that it spells differently a custom key: js-spa
// spells the protocol name value as valor, so js-spa {value: 1} has the custom
// key U+FDD0 followed by "value". node-speak's own JavaScript is js-eng, where
// listing such a key throws a TypeError if it collides with the core name, as
// it does there, and so does reading it, or the core name beside it.
// util.inspect lists and reads such keys as stored instead, and shows a
// custom key by its name, as JSON text does.

const {
  RegExpPrototypeExec,
  StringPrototypeSlice,
} = primordials;

const {
  constants: {
    ALL_PROPERTIES,
    ONLY_ENUMERABLE,
  },
  getOwnKeysAsStored,
  getOwnPropertyDescriptorAsStored,
} = internalBinding('util');

// U+FDD0 followed by a js-eng name.
const customKeyRegExp = /^\uFDD0[a-zA-Z_$][a-zA-Z_$0-9]*$/;

// Returns the own string keys of |object| as Object.keys(), or with
// |showHidden| Object.getOwnPropertyNames(), list them, but as stored.
function getOwnKeysForInspect(object, showHidden) {
  return getOwnKeysAsStored(object, showHidden ? ALL_PROPERTIES : ONLY_ENUMERABLE);
}

// Returns the descriptor of |object|'s own property |key|, as
// Object.getOwnPropertyDescriptor() does, but with |key| as stored.
function getOwnPropertyDescriptorForInspect(object, key) {
  return getOwnPropertyDescriptorAsStored(object, key);
}

// Returns how util.inspect shows string key |key|: a custom key as its name,
// and other keys as they are.
function showKey(key) {
  return RegExpPrototypeExec(customKeyRegExp, key) === null ?
    key : StringPrototypeSlice(key, 1);
}

module.exports = {
  getOwnKeysForInspect,
  getOwnPropertyDescriptorForInspect,
  showKey,
};
