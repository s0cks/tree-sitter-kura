; Kura highlights (nvim-treesitter capture names).
; Later patterns win over earlier ones, so general rules come first.

; ============================================================================
; Names
; ============================================================================
(identifier) @variable
(raw_name) @variable
(type_identifier) @type

(placeholder) @variable.builtin
(wildcard_pattern) @variable.builtin

; ============================================================================
; Literals
; ============================================================================
(integer) @number
(float) @number.float
(unit) @number
(boolean) @boolean
(none) @constant.builtin
(color) @constant.builtin

(string) @string
(string_content) @string
(escape_sequence) @string.escape
(interpolation
  "{" @punctuation.special
  "}" @punctuation.special)

(use_declaration path: (string) @string.special.path)

(comment) @comment @spell

; ============================================================================
; Types and constructors
; ============================================================================
(type_declaration name: (type_identifier) @type.definition)
(type_parameters (type_identifier) @type)

(variant_type name: (type_identifier) @constructor)
(variant_pattern name: (type_identifier) @constructor)
(call_expression function: (type_identifier) @constructor)

; A bare `Tick` / `None` used as a value is a variant constructor.
[
  (arguments (type_identifier) @constructor)
  (match_arm value: (type_identifier) @constructor)
  (select_arm value: (type_identifier) @constructor)
  (let_binding value: (type_identifier) @constructor)
  (function_declaration body: (type_identifier) @constructor)
  (record_pair value: (type_identifier) @constructor)
  (sequence (type_identifier) @constructor)
  (tuple (type_identifier) @constructor)
  (block (type_identifier) @constructor)
  (element_children (type_identifier) @constructor)
  (named_argument value: (type_identifier) @constructor)
]

(command_declaration
  name: (type_identifier) @type.definition)

(given_expression
  handler: (type_identifier) @type)

(qualified_type scope: (_) @module)
(use_declaration alias: (_) @module)

; ============================================================================
; Functions
; ============================================================================
(function_declaration name: (identifier) @function)
(extern_declaration name: (_) @function)
(extern_declaration symbol: (string) @string.special.symbol)

(call_expression function: (identifier) @function.call)
(call_expression
  function: (member_expression
    property: (member (identifier) @function.method.call)))

(parameter name: (identifier) @variable.parameter)
(lambda_parameter (identifier) @variable.parameter)
(variadic) @punctuation.special

; ============================================================================
; Fields and properties
; ============================================================================
(field_declaration name: (identifier) @variable.member)
(record_pair key: (identifier) @variable.member)
(record_pun name: (identifier) @variable.member)
(field_pattern name: (identifier) @variable.member)
(update_entry path: (path (identifier) @variable.member))
(member_expression property: (member (identifier) @variable.member))
(member_expression property: (member (type_identifier) @variable.member))
(path (member (identifier) @variable.member))

(named_argument name: (identifier) @property)

; ============================================================================
; UI elements and directives
; ============================================================================
(ui_element name: (identifier) @tag)
(set_rule element: (identifier) @tag)
"#" @tag.delimiter
(element_id name: (identifier) @label)
(element_id ":" @label)

(directive_name) @attribute

; ============================================================================
; Keywords
; ============================================================================
[
  "fn"
  "macro"
] @keyword.function

(macro_declaration
  name: (identifier) @function.macro)

(macro_call
  qualifier: (identifier) @module
  name: (identifier) @function.macro
  "!" @function.macro)

(macro_call
  name: (identifier) @function.macro
  "!" @function.macro)

(macro_capture
  "$" @punctuation.special
  name: (identifier) @variable.parameter
  ":" @punctuation.delimiter
  fragment: _ @type.builtin)

(macro_substitution
  "$" @punctuation.special
  name: (_) @variable.parameter)

(macro_repeat
  "$" @punctuation.special
  "(" @punctuation.bracket
  ")" @punctuation.bracket
  quantifier: _ @operator)

(macro_optional
  "$" @punctuation.special
  "(" @punctuation.bracket
  ")" @punctuation.bracket
  "?" @operator)

(macro_template_repeat
  "$" @punctuation.special
  "(" @punctuation.bracket
  ")" @punctuation.bracket)
[
  "type" 
  "distinct"
  "chan"
] @keyword.type

[
 "extern" 
 "pub"
 "sealed"
 "ghost"
 "comptime"
] @keyword.modifier
[ "use" "as" ] @keyword.import

[ "if" "else" "match" "when" "select" ] @keyword.conditional
[ "for" "in" "fold" ] @keyword.repeat

[ "assert" "static-assert" ] @keyword.debug

[
  "let" 
  "set"
  "benchmark"
  "concept"
  "law"
  "test"
  "defer"
  "cmd"
  "uses"
  "given"
] @keyword

"co" @keyword.function

(concept_declaration
  name: (type_identifier) @type.definition)
(law_declaration
  name: (identifier) @function)

(contract_clause
  kind: [
    "requires"
    "static-requires"
    "ensures"
    "static-ensures"
  ] @keyword)

; ============================================================================
; Operators and punctuation
; ============================================================================
[
  "=" "->" "|>" "<|" "|?>" "<?|" "|!>" "<!|" "|:>"
  ">>" "<<" "?>" "<?" "!>" "<!" ":>"
  "~>" "<~" "~?>" "<?~" "~!>" "<!~" "~:>" "~=>" "<=~"
  "<-" "<?-" "chan<-"
  ".." "..=" "..." "??" "!!" "||" "&&"
  "==" "!=" "<" "<=" ">" ">=" "+" "-" "*" "/" "%" "!" "|" "?"
  "+=" "-=" "*=" "/=" "%=" "&"
] @operator

"is" @keyword.operator
"implies" @keyword.operator

[ "(" ")" "[" "]" "{" "}" ] @punctuation.bracket
(type_parameters [ "<" ">" ] @punctuation.bracket)
(type_arguments [ "<" ">" ] @punctuation.bracket)

[ "," ":" "." "?." ] @punctuation.delimiter
