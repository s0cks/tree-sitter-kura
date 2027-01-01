; Kura textobjects (nvim-treesitter-textobjects capture names).

; functions and tests
(function_declaration body: (_) @function.inner) @function.outer
(test_declaration body: (test_body) @function.inner) @function.outer
(lambda body: (_) @function.inner) @function.outer

; parameters
(parameter) @parameter.inner @parameter.outer
(lambda_parameter) @parameter.inner @parameter.outer
(named_argument value: (_) @parameter.inner) @parameter.outer
(arguments (_) @parameter.inner @parameter.outer)
(tuple (_) @parameter.inner @parameter.outer)
(tuple_type (_) @parameter.inner @parameter.outer)
(tuple_pattern (_) @parameter.inner @parameter.outer)

; calls
(call_expression arguments: (arguments) @call.inner) @call.outer

; conditionals
(if_expression consequence: (block) @conditional.inner) @conditional.outer
(when_expression body: (block) @conditional.inner) @conditional.outer
(match_expression) @conditional.outer
(match_arm value: (_) @conditional.inner)
(select_expression) @conditional.outer
(select_arm value: (_) @conditional.inner)

; loops
(for_expression body: (_) @loop.inner) @loop.outer
(comprehension value: (_) @loop.inner) @loop.outer

; blocks
(block) @block.inner @block.outer
(element_children) @block.inner @block.outer
(test_body) @block.inner @block.outer
(defer_block) @block.inner @block.outer

(benchmark_declaration body: (block) @function.inner) @function.outer
(concept_declaration) @class.outer
(command_declaration) @class.outer

; types and records
(type_declaration type: (_) @class.inner) @class.outer
(record_type) @class.inner

; assignments
(let_binding pattern: (_) @assignment.lhs value: (_) @assignment.rhs) @assignment.outer
(record_pair key: (_) @assignment.lhs value: (_) @assignment.rhs) @assignment.outer

; asserts
(assert_statement) @statement.outer

; comments
(comment) @comment.outer

(macro_declaration) @function.outer

(macro_arm
  body: (macro_body) @function.inner)

(macro_call) @call.outer

(macro_call
  arguments: (macro_delimited_tt) @call.inner)
