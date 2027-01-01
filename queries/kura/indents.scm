; Kura indents (nvim-treesitter capture names).

[
  (block)
  (test_body)
  (element_children)
  (match_expression)
  (record)
  (record_type)
  (record_pattern)
  (record_update)
  (tuple)
  (tuple_type)
  (tuple_pattern)
  (sequence)
  (parameters)
  (extern_parameters)
  (lambda_parameters)
  (arguments)
  (element_arguments)
  (directive_arguments)
  (type_arguments)
  (parenthesized_expression)
  ; a body, value or arm that continues on the next line
  (function_declaration)
  (let_binding)
  (redefinition)
  (match_arm)
  (for_expression)
  (if_expression)
  (benchmark_declaration)
  (concept_declaration)
  (command_declaration)
  (benchmark_parameters)
  (given_expression)
  (select_expression)
  (select_arm)
  (fork_expression)
  (stream_expression)

  (macro_declaration)
  (macro_delimited_pattern)
  (macro_delimited_tt)
] @indent.begin

[
  "}"
  "]"
  ")"
] @indent.branch @indent.end

; `else` lines up with its `if`
(if_expression "else" @indent.branch)

(comment) @indent.auto
