; Scopes
[
  (source_file)
  (function_declaration)
  (test_declaration)
  (lambda)
  (block)
  (test_body)
  (element_children)
  (for_expression)
  (comprehension)
  (match_arm)
] @local.scope

; Definitions
(function_declaration name: (identifier) @local.definition.function)
(extern_declaration name: (identifier) @local.definition.function)
(type_declaration name: (type_identifier) @local.definition.type)
(parameter name: (identifier) @local.definition.parameter)
(lambda_parameters (identifier) @local.definition.parameter)
(let_binding pattern: (identifier) @local.definition.var)
(for_head index: (identifier) @local.definition.var)
(for_expression accumulator: (identifier) @local.definition.var)
(use_declaration alias: (_) @local.definition.import)

; Names bound by patterns
(field_pattern name: (identifier) @local.definition.var)
(field_pattern pattern: (identifier) @local.definition.var)
(tuple_pattern (identifier) @local.definition.var)
(match_arm pattern: (identifier) @local.definition.var)
(variant_pattern payload: (identifier) @local.definition.var)
(for_head element: (identifier) @local.definition.var)
(rest_pattern (identifier) @local.definition.var)

; References
(identifier) @local.reference
