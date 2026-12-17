#include "node_speak.h"
#include "util-inl.h"

namespace node {
namespace speak {

using v8::FunctionCallbackInfo;
using v8::Object;
using v8::Value;

void MarkSourceDialectCore(const FunctionCallbackInfo<Value>& args) {
  CHECK(args[0]->IsObject());
  args[0].As<Object>()->MarkSourceDialectCore();
}

}  // namespace speak
}  // namespace node
