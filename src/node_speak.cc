#include "node_speak.h"
#include "node_external_reference.h"
#include "node_speak_identifiers.h"
#include "util-inl.h"
#include "v8-initialization.h"

#include <cstring>

namespace node {
namespace speak {

using v8::Array;
using v8::Context;
using v8::Function;
using v8::FunctionCallbackInfo;
using v8::Isolate;
using v8::KeyConversionMode;
using v8::Local;
using v8::Name;
using v8::Object;
using v8::PropertyAttribute;
using v8::PropertyCallbackInfo;
using v8::PropertyFilter;
using v8::SideEffectType;
using v8::String;
using v8::V8;
using v8::Value;

namespace {

// Whether |object| has an own string-keyed property other than |ignored|.
bool HasOwnNamesBesides(Local<Context> context,
                        Local<Object> object,
                        std::initializer_list<const char*> ignored) {
  Isolate* isolate = context->GetIsolate();
  Local<Array> names;
  if (!object
           ->GetOwnPropertyNames(context,
                                 static_cast<PropertyFilter>(
                                     PropertyFilter::SKIP_SYMBOLS))
           .ToLocal(&names)) {
    return false;
  }
  for (uint32_t i = 0; i < names->Length(); i++) {
    Local<Value> name;
    if (!names->Get(context, i).ToLocal(&name) || !name->IsString()) continue;
    Utf8Value utf8(isolate, name);
    bool is_ignored = false;
    for (const char* ignore : ignored) {
      if (strcmp(*utf8, ignore) == 0) is_ignored = true;
    }
    if (!is_ignored) return true;
  }
  return false;
}

// Returns the value of |object|'s own data property |name|, or empty for an
// accessor or a missing property, without running a getter.
Local<Value> OwnDataValue(Local<Context> context,
                          Local<Object> object,
                          Local<Value> name) {
  Isolate* isolate = context->GetIsolate();
  Local<Value> descriptor;
  if (!name->IsName() ||
      !object->GetOwnPropertyDescriptor(context, name.As<v8::Name>())
           .ToLocal(&descriptor) ||
      !descriptor->IsObject()) {
    return {};
  }
  Local<Object> fields = descriptor.As<Object>();
  Local<String> value_key = FIXED_ONE_BYTE_STRING(isolate, "value");
  Local<Value> value;
  if (!fields->HasOwnProperty(context, value_key).FromMaybe(false) ||
      !fields->Get(context, value_key).ToLocal(&value)) {
    return {};
  }
  return value;
}

bool CanMark(Local<Value> value) {
  return value->IsObject() && !value->IsProxy();
}

// Marks |function| if it has properties of its own, and its prototype if that
// has properties besides constructor.
void MarkFunction(Local<Context> context, Local<Function> function) {
  if (HasOwnNamesBesides(
          context,
          function,
          {"length", "name", "prototype", "arguments", "caller"})) {
    function->MarkSourceDialectCore();
  }
  Local<Value> prototype = OwnDataValue(
      context, function, FIXED_ONE_BYTE_STRING(context->GetIsolate(),
                                               "prototype"));
  if (!prototype.IsEmpty() && CanMark(prototype) &&
      HasOwnNamesBesides(context, prototype.As<Object>(), {"constructor"})) {
    prototype.As<Object>()->MarkSourceDialectCore();
  }
}

}  // namespace

void MarkSourceDialectCoreExports(const FunctionCallbackInfo<Value>& args) {
  if (!CanMark(args[0])) return;
  Local<Context> context = args.GetIsolate()->GetCurrentContext();
  Local<Object> exports = args[0].As<Object>();
  exports->MarkSourceDialectCore();
  if (exports->IsFunction()) MarkFunction(context, exports.As<Function>());

  Local<Array> names;
  if (!exports
           ->GetOwnPropertyNames(context,
                                 static_cast<PropertyFilter>(
                                     PropertyFilter::SKIP_SYMBOLS))
           .ToLocal(&names)) {
    return;
  }
  for (uint32_t i = 0; i < names->Length(); i++) {
    Local<Value> name;
    if (!names->Get(context, i).ToLocal(&name)) continue;
    Local<Value> value = OwnDataValue(context, exports, name);
    if (!value.IsEmpty() && value->IsFunction() && !value->IsProxy()) {
      MarkFunction(context, value.As<Function>());
    }
  }
}

void RegisterIdentifiers() {
  V8::SetEmbedderIdentifiers(&embedder_identifiers::kEmbedderIdentifiers);
}

void MarkSourceDialectCore(const FunctionCallbackInfo<Value>& args) {
  CHECK(args[0]->IsObject());
  args[0].As<Object>()->MarkSourceDialectCore();
}

void GetDefaultSourceDialect(const FunctionCallbackInfo<Value>& args) {
  args.GetReturnValue().Set(OneByteString(args.GetIsolate(),
                                          V8::GetDefaultSourceDialect()));
}

Local<v8::Name> PlainKey(Isolate* isolate, Local<v8::Name> property) {
  if (!property->IsString()) return property;
  Local<String> key = property.As<String>();
  int length = key->Length();
  if (length < 2 || key->IsOneByte()) return property;
  String::Value chars(isolate, key);
  // U+FDD0, which cannot occur in an identifier, followed by a js-eng name.
  if ((*chars)[0] != 0xFDD0) return property;
  for (int i = 1; i < length; i++) {
    uint16_t c = (*chars)[i];
    bool letter = (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') ||
                  c == '_' || c == '$';
    if (!letter && (i == 1 || c < '0' || c > '9')) return property;
  }
  return String::NewFromTwoByte(isolate, *chars + 1,
                                v8::NewStringType::kNormal, length - 1)
      .ToLocalChecked();
}

void GetCallerSourceDialect(const FunctionCallbackInfo<Value>& args) {
  args.GetReturnValue().Set(OneByteString(
      args.GetIsolate(), args.GetIsolate()->GetCallerSourceDialect()));
}

void GetStackTraceSourceDialect(const FunctionCallbackInfo<Value>& args) {
  args.GetReturnValue().Set(OneByteString(
      args.GetIsolate(), v8::Exception::GetStackTraceSourceDialect(args[0])));
}

void HasCanonicalName(const FunctionCallbackInfo<Value>& args) {
  Local<Value> value = args[0];
  while (value->IsFunction() && !value->IsProxy()) {
    Local<Value> target = value.As<Function>()->GetBoundFunction();
    if (!target->IsFunction()) break;
    value = target;
  }
  if (!value->IsFunction() || value->IsProxy()) {
    return args.GetReturnValue().Set(false);
  }
  Local<Function> function = value.As<Function>();
  args.GetReturnValue().Set(
      function->ScriptId() == v8::UnboundScript::kNoScriptId ||
      function->GetScriptOrigin().Options().IsEmbedderCore());
}

namespace {

void Noop(const FunctionCallbackInfo<Value>& args) {}

// The getter of a name that DefineCanonicalName defines: the native name of a
// function of V8's API named |info.Data()|, which V8 shows in the spelling of
// the code that reads it. The function is made on each read: functions of V8's
// API cannot be in node-speak's startup snapshot, which has the console.
void CanonicalNameGetter(Local<Name> property,
                         const PropertyCallbackInfo<Value>& info) {
  Local<Context> context = info.GetIsolate()->GetCurrentContext();
  Local<Function> named;
  if (!Function::New(context,
                     Noop,
                     Local<Value>(),
                     0,
                     v8::ConstructorBehavior::kThrow,
                     SideEffectType::kHasNoSideEffect)
           .ToLocal(&named)) {
    return;
  }
  named->SetName(info.Data().As<String>());
  Local<Value> name;
  if (named->Get(context, property).ToLocal(&name)) {
    info.GetReturnValue().Set(name);
  }
}

}  // namespace

void DefineCanonicalName(const FunctionCallbackInfo<Value>& args) {
  CHECK(args[0]->IsFunction());
  CHECK(args[1]->IsString());
  Isolate* isolate = args.GetIsolate();
  Local<Context> context = isolate->GetCurrentContext();
  Local<Function> function = args[0].As<Function>();
  Local<String> name_string = FIXED_ONE_BYTE_STRING(isolate, "name");
  if (function->Delete(context, name_string).IsNothing()) return;
  USE(function->SetNativeDataProperty(
      context,
      name_string,
      CanonicalNameGetter,
      nullptr,
      args[1],
      static_cast<PropertyAttribute>(v8::ReadOnly | v8::DontEnum),
      SideEffectType::kHasNoSideEffect));
}

void RegisterCanonicalNameReferences(ExternalReferenceRegistry* registry) {
  registry->Register(DefineCanonicalName);
  registry->Register(CanonicalNameGetter);
  registry->Register(Noop);
}

void GetOwnKeysAsStored(const FunctionCallbackInfo<Value>& args) {
  CHECK(args[0]->IsObject());
  CHECK(args[1]->IsUint32());
  Local<Context> context = args.GetIsolate()->GetCurrentContext();
  PropertyFilter filter = static_cast<PropertyFilter>(
      args[1].As<v8::Uint32>()->Value() | PropertyFilter::SKIP_SYMBOLS);
  Local<Array> keys;
  if (args[0]
          .As<Object>()
          ->GetOwnPropertyNames(
              context, filter, KeyConversionMode::kConvertToString)
          .ToLocal(&keys)) {
    args.GetReturnValue().Set(keys);
  }
}

void GetOwnPropertyDescriptorAsStored(
    const FunctionCallbackInfo<Value>& args) {
  CHECK(args[0]->IsObject());
  CHECK(args[1]->IsName());
  Local<Context> context = args.GetIsolate()->GetCurrentContext();
  Local<Value> descriptor;
  if (args[0]
          .As<Object>()
          ->GetOwnPropertyDescriptor(context, args[1].As<v8::Name>())
          .ToLocal(&descriptor)) {
    args.GetReturnValue().Set(descriptor);
  }
}

}  // namespace speak
}  // namespace node
