'use strict';

// Node's own JavaScript, and objects that hold custom keys.
//
// A source dialect other than js-eng gives a js-eng name that it spells
// differently a custom key: js-spa spells the protocol name value as valor,
// so js-spa {valor: 1} has the key "value", and js-spa {value: 1} the custom
// key U+FDD0 followed by "value". Node's own JavaScript is js-eng, which
// spells that core name as the custom key's name. So listing a custom key
// there (Object.keys(), for-in) throws a TypeError where it collides with the
// core name, and so does reading the core name from an object that holds it.
// Reading a custom key by the key itself does not throw.
//
// Internals that take user objects as data use the functions here. Each
// does what the primordial of the same name does, unless that throws for such
// a collision: then it lists or reads keys as stored, so a custom key and the
// core name stay distinct properties, as they are for the code that defined
// them. APIs that take keys as strings (query parameters, headers,
// environment variables, option names) take a custom key by its name instead,
// as JSON text holds it: see withPlainKeys().

const {
  FunctionPrototypeCall,
  ObjectGetOwnPropertyDescriptor: PrimordialGetOwnPropertyDescriptor,
  ObjectGetOwnPropertyNames: PrimordialGetOwnPropertyNames,
  ObjectGetPrototypeOf,
  ObjectKeys: PrimordialKeys,
  ObjectPrototypeHasOwnProperty: PrimordialHasOwnProperty,
  ObjectPrototypePropertyIsEnumerable: PrimordialPropertyIsEnumerable,
  RegExpPrototypeExec,
  SafeSet,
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
const { isNativeError } = require('internal/util/types');

// V8's SourceDialectNameCollision message.
const collisionMessageRegExp =
  /^Property name '.*' is ambiguous: .* another source dialect defined under that name$/s;

// U+FDD0 followed by a js-eng name.
const customKeyRegExp = /^\uFDD0[a-zA-Z_$][a-zA-Z_$0-9]*$/;

// Returns whether |err| is the TypeError that listing or reading a key that
// collides in js-eng throws.
function isCollision(err) {
  return isNativeError(err) && err.name === 'TypeError' &&
    RegExpPrototypeExec(collisionMessageRegExp, err.message) !== null;
}

function rethrowUnlessCollision(err) {
  if (!isCollision(err)) throw err;
}

// Returns string key |key| by its name: a custom key without its prefix, and
// other keys as they are.
function plainKey(key) {
  return RegExpPrototypeExec(customKeyRegExp, key) === null ?
    key : StringPrototypeSlice(key, 1);
}

// Returns the value that a read from |receiver| gives for the property that
// |descriptor| describes.
function valueOf(descriptor, receiver) {
  if (!PrimordialHasOwnProperty(descriptor, 'get')) return descriptor.value;
  const { get } = descriptor;
  return get === undefined ? undefined : FunctionPrototypeCall(get, receiver);
}

// Object.keys(object).
function ObjectKeys(object) {
  try {
    return PrimordialKeys(object);
  } catch (err) {
    rethrowUnlessCollision(err);
    return getOwnKeysAsStored(object, ONLY_ENUMERABLE);
  }
}

// Object.getOwnPropertyNames(object).
function ObjectGetOwnPropertyNames(object) {
  try {
    return PrimordialGetOwnPropertyNames(object);
  } catch (err) {
    rethrowUnlessCollision(err);
    return getOwnKeysAsStored(object, ALL_PROPERTIES);
  }
}

// Object.getOwnPropertyDescriptor(object, key).
function ObjectGetOwnPropertyDescriptor(object, key) {
  try {
    return PrimordialGetOwnPropertyDescriptor(object, key);
  } catch (err) {
    rethrowUnlessCollision(err);
    return getOwnPropertyDescriptorAsStored(object, key);
  }
}

// Object.prototype.hasOwnProperty.call(object, key).
function ObjectPrototypeHasOwnProperty(object, key) {
  try {
    return PrimordialHasOwnProperty(object, key);
  } catch (err) {
    rethrowUnlessCollision(err);
    return getOwnPropertyDescriptorAsStored(object, key) !== undefined;
  }
}

// Object.prototype.propertyIsEnumerable.call(object, key).
function ObjectPrototypePropertyIsEnumerable(object, key) {
  try {
    return PrimordialPropertyIsEnumerable(object, key);
  } catch (err) {
    rethrowUnlessCollision(err);
    const descriptor = getOwnPropertyDescriptorAsStored(object, key);
    return descriptor !== undefined && descriptor.enumerable;
  }
}

// object[key], for an object |object|.
function getProperty(object, key) {
  try {
    return object[key];
  } catch (err) {
    rethrowUnlessCollision(err);
    for (let holder = object; holder !== null;
      holder = ObjectGetPrototypeOf(holder)) {
      const descriptor = getOwnPropertyDescriptorAsStored(holder, key);
      if (descriptor !== undefined) return valueOf(descriptor, object);
    }
    return undefined;
  }
}

// Whether |object|, an object, has or inherits |key|: key in object.
function hasProperty(object, key) {
  try {
    return key in object;
  } catch (err) {
    rethrowUnlessCollision(err);
    for (let holder = object; holder !== null;
      holder = ObjectGetPrototypeOf(holder)) {
      if (getOwnPropertyDescriptorAsStored(holder, key) !== undefined) {
        return true;
      }
    }
    return false;
  }
}

// For APIs that take the keys of |object| as strings, after |err|: rethrows
// |err| unless it is a collision, and otherwise returns a copy of |object|
// with a null prototype. The copy has the own enumerable string keys of
// |object|, and with |inherited| also those of its prototypes, as for-in
// lists them. A custom key is there by its name, and each value is the one a
// read of the key as stored gives. Where two keys have the same name, as in
// js-spa {valor: 1, value: 2}, the copy holds the later one, as
// URLSearchParams does with keys that are the same once converted, and own
// keys come before inherited ones.
function withPlainKeys(err, object, inherited = false) {
  rethrowUnlessCollision(err);
  const copy = { __proto__: null };
  const seen = new SafeSet();
  let holder = object;
  do {
    const own = holder === object;
    const keys = getOwnKeysAsStored(holder, ALL_PROPERTIES);
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      if (seen.has(key)) continue;
      seen.add(key);
      const descriptor = getOwnPropertyDescriptorAsStored(holder, key);
      if (descriptor === undefined || !descriptor.enumerable) continue;
      const name = plainKey(key);
      if (!own && PrimordialHasOwnProperty(copy, name)) continue;
      copy[name] = valueOf(descriptor, object);
    }
    holder = inherited ? ObjectGetPrototypeOf(holder) : null;
  } while (holder !== null);
  return copy;
}

// Returns |object| if js-eng code lists its keys, and otherwise its copy
// with plain keys; see withPlainKeys().
function plainKeyed(object) {
  try {
    PrimordialKeys(object);
    return object;
  } catch (err) {
    return withPlainKeys(err, object);
  }
}

module.exports = {
  ObjectGetOwnPropertyDescriptor,
  ObjectGetOwnPropertyNames,
  ObjectKeys,
  ObjectPrototypeHasOwnProperty,
  ObjectPrototypePropertyIsEnumerable,
  getProperty,
  hasProperty,
  isCollision,
  plainKey,
  plainKeyed,
  withPlainKeys,
};
