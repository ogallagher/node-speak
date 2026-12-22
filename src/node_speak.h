#ifndef SRC_NODE_SPEAK_H_
#define SRC_NODE_SPEAK_H_

#if defined(NODE_WANT_INTERNALS) && NODE_WANT_INTERNALS

#include "util.h"
#include "v8.h"

namespace node {
class ExternalReferenceRegistry;

namespace speak {

// node-speak's own JavaScript (the lib/ builtins, and sources it generates
// such as the require(esm) facade) is written in js-eng. V8's
// --source-dialect flag sets the dialect of user JavaScript that has no
// sourceDialect magic comment; compiling node-speak's own JavaScript with
// js-eng as the default keeps that flag from changing how it parses.
inline v8::Local<v8::String> InternalSourceDialect(v8::Isolate* isolate) {
  return FIXED_ONE_BYTE_STRING(isolate, "js-eng");
}

// Registers node-speak's vocabulary (src/node_speak_identifiers.h, generated
// from packages/nspeak-identifiers) with V8: the dialect spellings of Node's
// globals and of the properties of its objects. Call it once per process,
// before v8::V8::Initialize().
void RegisterIdentifiers();

// The origin for compiling node-speak's own JavaScript: a shared cross origin
// script or module named |resource_name|, in InternalSourceDialect(). Its
// functions are embedder core, so their names show in the reader's dialect
// (fs.leeArchivo.nombre is 'leeArchivo' in js-spa).
inline v8::ScriptOrigin InternalScriptOrigin(v8::Isolate* isolate,
                                             v8::Local<v8::Value> resource_name,
                                             bool is_module = false) {
  return v8::ScriptOrigin(isolate,
                          resource_name,
                          0,                       // line offset
                          0,                       // column offset
                          true,                    // is shared cross origin
                          -1,                      // script id
                          v8::Local<v8::Value>(),  // source map URL
                          false,                   // is opaque
                          false,                   // is WASM
                          is_module,
                          v8::Local<v8::Data>(),  // host defined options
                          InternalSourceDialect(isolate),
                          true);  // is embedder core
}

// Returns |args|[|index|], the optional default source dialect that
// node-speak's own JavaScript passes to an internal compile binding (see
// lib/internal/speak/source_dialect.js): a dialect name, or empty to use
// --source-dialect when it is undefined or missing. Only node-speak's own
// JavaScript passes it, so the name is not validated here.
inline v8::Local<v8::String> SourceDialectArg(
    const v8::FunctionCallbackInfo<v8::Value>& args, int index) {
  if (index >= args.Length() || args[index]->IsUndefined()) return {};
  CHECK(args[index]->IsString());
  return args[index].As<v8::String>();
}

// markSourceDialectCore(object), in the util binding: marks an object of
// node-speak's own API as core, as V8's builtin objects are, so that code in
// each source dialect names its properties by the dialect's spellings. For
// objects that replace a V8 builtin, such as the console. The mark applies to
// the object and what inherits from it; see
// v8::Object::MarkSourceDialectCore().
void MarkSourceDialectCore(const v8::FunctionCallbackInfo<v8::Value>& args);

// markSourceDialectCoreExports(exports), in the util binding: marks the
// exports of a builtin module as core. That is |exports| itself, if it is an
// object, and each function among it and its own data properties that has
// properties of its own, such as a class's static methods, with its
// prototype if that has properties besides constructor. Does not run getters
// or mark the objects that the exports hold, such as fs.constants, which are
// keyed by data.
void MarkSourceDialectCoreExports(
    const v8::FunctionCallbackInfo<v8::Value>& args);

// getDefaultSourceDialect(), in the util binding: the dialect that
// --source-dialect selects now for user JavaScript without a sourceDialect
// magic comment, such as the lines typed in the REPL ('js-spa'); see
// v8::V8::GetDefaultSourceDialect().
void GetDefaultSourceDialect(const v8::FunctionCallbackInfo<v8::Value>& args);

// getCallerSourceDialect(), in the util binding: the dialect of the code that
// called node-speak's API, that of the topmost JavaScript frame that is not
// node-speak's own ('js-spa'), or 'js-eng' without one. util.inspect shows
// values in it; see v8::Isolate::GetCallerSourceDialect().
void GetCallerSourceDialect(const v8::FunctionCallbackInfo<v8::Value>& args);

// getStackTraceSourceDialect(error), in the util binding: the dialect of the
// code that captured the stack trace of |error| ('js-spa'), while the stack is
// being formatted. V8 shows the names of builtins in its call sites in this
// dialect; node-speak shows the name of a builtin error before them in it too.
// See v8::Exception::GetStackTraceSourceDialect().
void GetStackTraceSourceDialect(
    const v8::FunctionCallbackInfo<v8::Value>& args);

// hasCanonicalName(value), in the util binding: whether |value| is a function,
// or a function bound to one, that a builtin or node-speak's own JavaScript
// defines, whose names are canonical. V8 shows such a function's native name
// in the spelling of the code that reads it, but a name that the function's
// code sets as a string as stored; util.inspect shows those in the reader's
// spelling.
void HasCanonicalName(const v8::FunctionCallbackInfo<v8::Value>& args);

// defineCanonicalName(fn, name), in the util binding: gives |fn| the name
// |name|, a canonical name, as a native data property that shows in the
// spelling of the code that reads it, as V8 shows the names of builtins: so
// the methods of node-speak's console, which are bound functions, are named
// reg in js-spa, though bind names them 'bound log'. The property is
// read-only, not enumerable and configurable, like one that
// Object.defineProperty(fn, 'name', { value: name }) redefines.
void DefineCanonicalName(const v8::FunctionCallbackInfo<v8::Value>& args);
void RegisterCanonicalNameReferences(ExternalReferenceRegistry* registry);

// Returns |property| with a custom key (see getOwnKeysAsStored) as its name,
// and other keys as they are. For objects keyed by strings outside V8, such
// as process.env: js-spa process.env.value reads the variable value, though
// js-spa spells the protocol name value as valor, which makes value a custom
// key in js-spa.
v8::Local<v8::Name> PlainKey(v8::Isolate* isolate,
                             v8::Local<v8::Name> property);

// getOwnKeysAsStored(object, filter), in the util binding: the own string
// keys of |object| that |filter| (a v8::PropertyFilter) selects, indices
// included, in the order Object.keys() lists them, but as V8 stores them. A
// custom key, which a source dialect other than js-eng gives a js-eng name
// that it spells differently (js-spa {value: 1}, since js-spa spells the
// protocol name as valor), is U+FDD0 followed by the name. Object.keys() in
// node-speak's own js-eng JavaScript throws where such a key collides with
// the core name; util.inspect lists the keys here instead.
void GetOwnKeysAsStored(const v8::FunctionCallbackInfo<v8::Value>& args);

// getOwnPropertyDescriptorAsStored(object, key), in the util binding: the
// descriptor of |object|'s own property |key|, a key as stored (see
// getOwnKeysAsStored), or undefined. Object.getOwnPropertyDescriptor() in
// js-eng throws for any key that collides on |object|, the core name included.
void GetOwnPropertyDescriptorAsStored(
    const v8::FunctionCallbackInfo<v8::Value>& args);

}  // namespace speak
}  // namespace node

#endif  // defined(NODE_WANT_INTERNALS) && NODE_WANT_INTERNALS

#endif  // SRC_NODE_SPEAK_H_
