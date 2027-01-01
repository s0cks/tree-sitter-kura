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
  (select_expression)
  (select_arm)
] @local.scope

; Definitions
(function_declaration name: (identifier) @local.definition.function)
(extern_declaration name: (identifier) @local.definition.function)
(type_declaration name: (type_identifier) @local.definition.type)
(parameter name: (identifier) @local.definition.parameter)
(lambda_parameter (identifier) @local.definition.parameter)
(lambda_tuple_pattern (identifier) @local.definition.parameter)
(lambda_field_pattern name: (identifier) @local.definition.parameter)
(lambda_field_pattern pattern: (identifier) @local.definition.parameter)
(rest_pattern (identifier) @local.definition.parameter)
(let_binding pattern: (identifier) @local.definition.var)
(for_head index: (identifier) @local.definition.var)
(for_expression accumulator: (identifier) @local.definition.var)
(use_declaration alias: (_) @local.definition.import)

(benchmark_declaration) @local.scope
(concept_declaration name: (type_identifier) @local.definition.type)
(command_declaration name: (type_identifier) @local.definition.type)
(benchmark_parameters name: (identifier) @local.definition.parameter)

; Names bound by patterns
(field_pattern name: (identifier) @local.definition.var)
(field_pattern pattern: (identifier) @local.definition.var)
(tuple_pattern (identifier) @local.definition.var)
(match_arm pattern: (identifier) @local.definition.var)
(select_arm binding: (identifier) @local.definition.var)
(variant_pattern payload: (identifier) @local.definition.var)
(for_head element: (identifier) @local.definition.var)
(rest_pattern (identifier) @local.definition.var)

; References
(identifier) @local.reference

; Macro definitions
(macro_declaration
  name: (identifier) @local.definition.macro)

; Each arm is its own capture scope
(macro_arm) @local.scope

(macro_capture
  name: (identifier) @local.definition.parameter)

(macro_substitution
  name: (identifier) @local.reference)

; Macro call references
(macro_call
  name: (identifier) @local.reference)
