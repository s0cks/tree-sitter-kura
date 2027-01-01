/**
 * @file Kura grammar for tree-sitter.
 * @license ISC
 *
 * Tracks kura.ebnf (the master grammar, derived from the hand-written parser in
 * s0cks/kura compiler/frontend/syntax). If this file and the compiler disagree,
 * the compiler wins.
 *
 * Things tree-sitter can't say on its own are handled by src/scanner.c: a `[` or
 * `..` / `..=` at the start of a line begins something new instead of continuing
 * the line before it.
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const PREC = {
  fork: 1,
  pipe: 2,
  stream: 3,
  channel_send: 4,
  error_coalesce: 5,
  compose: 6,
  range: 7,
  coalesce: 8,
  implies: 9,
  or: 10,
  and: 11,
  is: 12,
  equality: 13,
  comparison: 14,
  additive: 15,
  multiplicative: 16,
  channel_merge: 17,
  channel_join: 18,
  unary: 19,
  postfix: 20,
};

/** @param {GrammarSymbols<string>} $ */
const lambdaTupleElem = ($) =>
  choice(
    $.identifier,
    $.wildcard_pattern,
    $.lambda_record_pattern,
    $.lambda_tuple_pattern,
    $.rest_pattern,
  );

const KEYWORDS = [
  "let",
  "fn",
  "type",
  "if",
  "else",
  "match",
  "for",
  "in",
  "fold",
  "use",
  "as",
  "extern",
  "when",
  "is",
  "static-assert",
  "true",
  "false",
  "None",
  "test",
  "assert",
  "set",
  "benchmark",
  "requires",
  "static-requires",
  "ensures",
  "static-ensures",
  "implies",
  "concept",
  "law", // TODO(@s0cks): remove
  "comptime",
  "given",
  "cmd",
  "must",
  "co",
  "ghost",
  "uses",
  "pub",
  "sealed",
  "chan",
  "select",
  "macro",
];

const COLORS = [
  "black",
  "white",
  "red",
  "green",
  "blue",
  "yellow",
  "cyan",
  "magenta",
  "gray",
  "orange",
  "purple",
  "transparent",
];

/** @param {Rule} rule */
const sep1 = (rule) => seq(rule, repeat(seq(",", rule)));
/** @param {Rule} rule */
const commaSep = (rule) => optional(seq(sep1(rule), optional(",")));

export default grammar({
  name: "kura",

  word: ($) => $.identifier,

  extras: ($) => [/\s/, $.comment],

  externals: ($) => [
    $._index_lbrack, // `[` on the same line as what it indexes
    $._infix_dotdot, // `..`  on the same line as its start
    $._infix_dotdoteq, // `..=` on the same line as its start
  ],

  supertypes: ($) => [$._expression, $._type, $._pattern, $._declaration],

  inline: ($) => [$._statement, $._range_op],

  conflicts: ($) => [
    [$.placeholder, $.wildcard_pattern],
    [$.function_type, $.tuple_type],
    [$.record, $.block],
    [$.record, $.block, $.lambda_record_pattern],
    [$.record_pun, $.lambda_field_pattern],
    [$._primary, $.lambda_field_pattern],
    [$._primary, $.rest_pattern],
    [$._primary, $.path],
    [$.binary_expression, $.range_expression],
    [$.ui_element],
    [$.binary_expression],
    [$.variant_pattern],
    [$.variant_pattern, $.record_pattern],
    [$.literal_pattern, $._range_end],
    [$.range_pattern],
    [$.defer_block, $._primary],
    [$._primary, $.lambda_parameter],
    [$._primary, $.lambda_parameter, $.lambda_tuple_pattern],
    [$.lambda_parameter, $.lambda_tuple_pattern],
    [$.macro_declaration, $.macro_delimited_pattern],
    [$._primary, $.macro_call],
    [$._primary, $.path, $.macro_call],
    [$.macro_repeat, $._macro_separator_token],
    [$.macro_template_repeat, $._macro_separator_token],
  ],

  rules: {
    // ==========================================================================
    // Declarations
    // ==========================================================================
    source_file: ($) => repeat($._item),

    comment: (_) => token(seq("//", /[^\n]*/)),

    _item: ($) => choice($._declaration, $.set_rule, $.static_assert),

    _declaration: ($) =>
      choice(
        $.type_declaration,
        $.function_declaration,
        $.test_declaration,
        $.benchmark_declaration,
        $.extern_declaration,
        $.use_declaration,
        $.let_binding,
        $.redefinition,
        $.concept_declaration,
        $.command_declaration,
        $.macro_declaration,
      ),

    _directives: ($) => repeat1($.directive),

    directive: ($) =>
      seq(
        field("name", $.directive_name),
        optional(field("arguments", $.directive_arguments)),
      ),
    directive_name: (_) => token(/@[a-z][a-z0-9]*(-[a-z0-9]+)*/),
    directive_arguments: ($) => seq("(", commaSep($._ui_argument), ")"),

    let_binding: ($) =>
      seq(
        optional($._directives),
        optional("ghost"),
        optional("pub"),
        "let",
        field(
          "pattern",
          choice(
            $.identifier,
            $.type_identifier,
            $.record_pattern,
            $.tuple_pattern,
          ),
        ),
        optional(seq(":", field("type", $._type))),
        "=",
        field("value", $._expression),
      ),

    given_expression: ($) =>
      prec.right(
        seq(
          "given",
          field("handler", $._operation),
          optional(field("inline_record", $.record)),
          optional(field("body", $.block)),
        ),
      ),

    concept_declaration: ($) =>
      prec.dynamic(
        1,
        seq(
          optional($._directives),
          optional("pub"),
          optional("sealed"),
          "concept",
          field("name", $.type_identifier),
          optional(field("type_parameters", $.type_parameters)),
          choice(
            seq("=", field("alias", $._type)),
            seq(
              optional(seq(":", field("bounds", $._type))),
              "{",
              repeat(
                choice(
                  seq($.field_declaration, optional(",")),
                  seq($.law_declaration, optional(",")),
                ),
              ),
              "}",
            ),
          ),
          optional(seq("when", field("predicate", $._expression))),
        ),
      ),

    law_declaration: ($) =>
      seq(
        token(prec(1, "law")),
        field("name", $.identifier),
        optional(field("parameters", $.parameters)),
        "->",
        field("body", $._expression),
      ),

    // `x = expr`
    redefinition: ($) =>
      seq(field("name", $.identifier), "=", field("value", $._expression)),

    macro_declaration: ($) =>
      seq(
        optional($._directives),
        optional("pub"),
        "macro",
        field("name", $.identifier),
        choice(
          // Multi-arm block form: `macro vec { () -> [] ( $( $x:expr ),+ ) -> [ $( $x ),+ ] }`
          seq("{", repeat(seq($.macro_arm, optional(","))), "}"),
          // Single-arm unbraced form: `macro my-let ($x:ident) -> ...`
          $.macro_arm,
        ),
      ),

    macro_arm: ($) =>
      seq(
        field("pattern", repeat1($._macro_pattern)),
        "->",
        field("body", $.macro_body),
      ),

    _macro_pattern: ($) =>
      choice(
        $.macro_capture,
        $.macro_repeat,
        $.macro_optional,
        $.macro_delimited_pattern,
        $._macro_literal_token,
      ),

    // `$name:frag`
    macro_capture: ($) =>
      seq(
        "$",
        field("name", $.identifier),
        ":",
        field(
          "fragment",
          choice("ident", "expr", "type", "stmt", "block", "pat", "lit", "tt"),
        ),
      ),

    macro_repeat: ($) =>
      seq(
        "$",
        "(",
        repeat($._macro_pattern),
        ")",
        optional(field("separator", $._macro_separator_token)),
        field("quantifier", choice("*", "+")),
      ),

    macro_optional: ($) => seq("$", "(", repeat($._macro_pattern), ")", "?"),

    macro_body: ($) => prec.right(repeat1($._macro_tt_atom)),

    macro_delimited_pattern: ($) =>
      choice(
        seq("(", repeat($._macro_pattern), ")"),
        seq("[", repeat($._macro_pattern), "]"),
        seq("{", repeat($._macro_pattern), "}"),
      ),

    _macro_tt_atom: ($) =>
      choice(
        $.macro_substitution,
        $.macro_template_repeat,
        $.macro_delimited_tt,
        $._macro_literal_token,
      ),

    // `$var` inside macro RHS
    macro_substitution: ($) =>
      seq("$", field("name", choice($.identifier, "type"))),

    macro_template_repeat: ($) =>
      seq(
        "$",
        "(",
        repeat($._macro_tt_atom),
        ")",
        choice(
          "?",
          seq(
            optional(field("separator", $._macro_separator_token)),
            choice("*", "+"),
          ),
        ),
      ),

    macro_delimited_tt: ($) =>
      choice(
        seq("(", repeat($._macro_tt_atom), ")"),
        seq("[", repeat($._macro_tt_atom), "]"),
        seq("{", repeat($._macro_tt_atom), "}"),
      ),

    // Any non-delimiter token inside a macro pattern or template body
    _macro_literal_token: ($) =>
      choice(
        $.identifier,
        $.type_identifier,
        $.integer,
        $.float,
        $.string,
        $.boolean,
        $.unit,
        $.color,
        // Keywords & operators allowed inside macro bodies
        "let",
        "fn",
        "type",
        "if",
        "else",
        "match",
        "for",
        "in",
        "fold",
        "when",
        "is",
        "defer",
        "assert",
        "static-assert",
        "pub",
        "sealed",
        "ghost",
        "co",
        "given",
        "select",
        ":",
        ",",
        ";",
        ".",
        "..",
        "..=",
        "...",
        "=",
        "==",
        "!=",
        "<",
        "<=",
        ">",
        ">=",
        "+",
        "-",
        "*",
        "/",
        "%",
        "&&",
        "||",
        "!",
        "?",
        "??",
        "|",
        "&",
        "~",
        "#",
        "@",
        "=>",
        "|>",
        "<|",
        "<-",
        "~>",
      ),

    _macro_separator_token: ($) =>
      choice(",", ";", "+", "-", "*", "/", "|", "&", ":", "=>"),

    macro_call: ($) =>
      prec.right(
        seq(
          optional(seq(field("qualifier", $.identifier), ".")),
          field("name", $.identifier),
          token.immediate("!"),
          field("arguments", $.macro_delimited_tt),
          optional(
            prec.dynamic(
              -1,
              field("body", seq("{", repeat($._macro_tt_atom), "}")),
            ),
          ),
        ),
      ),

    command_declaration: ($) =>
      prec.dynamic(
        1,
        seq(
          optional($._directives),
          optional("pub"),
          optional(choice("sealed", "extern")),
          "cmd",
          field("name", $.type_identifier),
          optional(field("type_parameters", $.type_parameters)),
          choice(
            seq("=", field("alias", $._type)),
            seq("{", repeat(seq($.field_declaration, optional(","))), "}"),
          ),
          optional(seq("when", field("predicate", $._expression))),
        ),
      ),

    type_declaration: ($) =>
      seq(
        optional($._directives),
        optional("pub"),
        optional("sealed"),
        "type",
        field("name", $.type_identifier),
        optional(field("type_parameters", $.type_parameters)),
        "=",
        optional("distinct"),
        field("type", $._type),
        optional(seq("when", field("predicate", $._expression))),
      ),
    type_parameters: ($) => seq("<", sep1($.type_identifier), ">"),

    uses_clause: ($) => seq("uses", sep1($._type_atom)),

    contract_clause: ($) =>
      choice(
        $.uses_clause,
        seq(
          field(
            "kind",
            choice("requires", "ensures", "static-requires", "static-ensures"),
          ),
          field("condition", $._expression),
        ),
      ),

    function_declaration: ($) =>
      seq(
        optional($._directives),
        optional("pub"),
        optional("ghost"),
        optional("comptime"),
        optional("co"),
        "fn",
        field("name", $.identifier),
        optional(field("type_parameters", $.type_parameters)),
        field("parameters", $.parameters),
        optional(seq(":", field("return_type", $._type))),
        repeat(field("contract", $.contract_clause)),
        "->",
        repeat($.set_rule),
        field("body", $._expression),
      ),
    parameters: ($) => seq("(", commaSep($.parameter), ")"),
    parameter: ($) =>
      seq(
        field("name", choice($.identifier, $.record_pattern, $.tuple_pattern)),
        ":",
        field("type", $._type),
        optional(seq("=", field("default", $._expression))),
      ),

    extern_declaration: ($) =>
      seq(
        optional($._directives),
        optional("pub"),
        "extern",
        optional(field("symbol", $.string)),
        optional("co"),
        "fn",
        field("name", $._c_name),
        field("parameters", $.extern_parameters),
        ":",
        field("return_type", $._type),
        repeat(field("contract", $.contract_clause)),
        optional(seq("->", field("body", $._expression))),
      ),
    extern_parameters: ($) =>
      seq(
        "(",
        optional(
          choice(
            $.variadic,
            seq(
              sep1($.parameter),
              optional(seq(",", $.variadic)),
              optional(","),
            ),
          ),
        ),
        ")",
      ),
    variadic: (_) => "...",
    _c_name: ($) => choice($.identifier, $.type_identifier, $.raw_name),

    use_declaration: ($) =>
      seq(
        optional($._directives),
        "use",
        field("path", $.string),
        optional(
          seq("as", field("alias", choice($.identifier, $.type_identifier))),
        ),
      ),

    // `set button(fill: black)`
    set_rule: ($) =>
      seq(
        "set",
        field("element", $.identifier),
        field("arguments", $.element_arguments),
      ),

    static_assert: ($) =>
      seq(
        "static-assert",
        "(",
        field("condition", $._expression),
        optional(seq(",", field("message", $.string))),
        optional(","),
        ")",
      ),

    defer_block: ($) => seq("defer", choice($._expression, $.block)),

    // ==========================================================================
    // Benchmarks
    // ==========================================================================
    benchmark_declaration: ($) =>
      seq(
        optional($._directives),
        "benchmark",
        field("name", $.string),
        optional(field("parameters", $.benchmark_parameters)),
        field("body", $.block),
      ),

    benchmark_parameters: ($) =>
      seq(
        "(",
        optional(
          seq(
            field("name", $.identifier),
            optional(seq(":", field("type", $._type))),
          ),
        ),
        ")",
      ),

    // ==========================================================================
    // Unit tests
    // ==========================================================================
    test_declaration: ($) =>
      seq(
        optional($._directives),
        "test",
        field("name", $.string),
        field("body", $.test_body),
      ),

    // Like a block, plus `assert`, which is only legal directly in a test body.
    test_body: ($) =>
      seq("{", repeat(choice($.assert_statement, $._statement)), "}"),

    // assert(cond)   assert(cond, "message")   assert(cond,)
    assert_statement: ($) =>
      seq(
        "assert",
        "(",
        field("condition", $._expression),
        optional(seq(",", optional(field("message", $.string)))),
        ")",
      ),

    // ==========================================================================
    // Types
    // ==========================================================================
    _type_atom: ($) =>
      choice(
        $.variant_type,
        $.type_reference,
        $.qualified_type,
        $.none,
        $.record_type,
        $.function_type,
        $.tuple_type,
        $.channel_type,
        $.optional_type,
        $.failible_type,
      ),

    _type: ($) => choice($.union_type, $.intersection_type, $._type_atom),

    optional_type: ($) => prec.left(3, seq(field("type", $._type_atom), "?")),
    failible_type: ($) => prec.left(3, seq(field("type", $._type_atom), "!")),

    channel_type: ($) =>
      prec.right(
        seq(
          choice(seq("<-", "chan"), "chan<-", "chan"),
          field("element", $._type_atom),
        ),
      ),

    intersection_type: ($) =>
      prec.left(
        2,
        seq(choice($.intersection_type, $._type_atom), "&", $._type_atom),
      ),

    union_type: ($) =>
      prec.left(
        1,
        seq($._type, "|", choice($.intersection_type, $._type_atom)),
      ),

    tuple_type: ($) =>
      seq("(", $._type, ",", repeat(seq($._type, ",")), optional($._type), ")"),

    function_type: ($) =>
      prec.dynamic(
        1,
        prec.right(
          seq(
            optional("co"),
            "(",
            commaSep($._type),
            ")",
            "->",
            field("return_type", $._type),
          ),
        ),
      ),
    variant_type: ($) =>
      seq(
        field("name", $.type_identifier),
        "(",
        field("payload", $._type),
        ")",
      ),
    type_reference: ($) =>
      seq(
        field("name", $.type_identifier),
        optional(field("arguments", $.type_arguments)),
      ),
    qualified_type: ($) =>
      seq(
        field("scope", choice($.identifier, $.type_identifier)),
        ".",
        field("name", $._c_name),
        optional(field("arguments", $.type_arguments)),
      ),
    record_type: ($) => seq("{", commaSep($.field_declaration), "}"),
    field_declaration: ($) =>
      seq(
        field("name", $.identifier),
        optional("?"),
        ":",
        field("type", $._type),
      ),
    type_arguments: ($) => seq("<", sep1($._type), ">"),

    // ==========================================================================
    // Expressions (loosest to tightest: pipe, compose, range, ??, ||, &&, is,
    // ==/!=, comparison, +/-, * / %, unary, postfix)
    // ==========================================================================
    _expression: ($) =>
      choice(
        $.fork_expression,
        $.pipe_expression,
        $.stream_expression,
        $._operation,
      ),

    _operation: ($) =>
      choice(
        $.binary_expression,
        $.is_expression,
        $.range_expression,
        $.channel_send,
        $.channel_recv,
        $.error_coalesce,
        $.error_propagate,
        $.unary_expression,
        $.call_expression,
        $.member_expression,
        $.index_expression,
        $._primary,
      ),

    fork_expression: ($) =>
      prec.right(
        PREC.fork,
        seq(
          field("input", $._expression),
          field("operator", choice("|:>", ":>", "~:>")),
          field("ok_branch", $._expression),
          ":",
          field("err_branch", $._expression),
        ),
      ),

    // Eager value pipes: `|>`, `<|`, `|?>`, `<?|`, `|!>`, `<!|`
    pipe_expression: ($) =>
      choice(
        prec.left(
          PREC.pipe,
          seq(
            field("left", $._expression),
            field("operator", choice("|>", "|?>", "|!>")),
            field("right", choice($.stream_expression, $._operation)),
          ),
        ),
        prec.right(
          PREC.pipe,
          seq(
            field("left", choice($.stream_expression, $._operation)),
            field("operator", choice("<|", "<?|", "<!|")),
            field("right", $._expression),
          ),
        ),
      ),

    // Stream forwarding pipes: `~>`, `<~`, `~?>`, `<?~`, `~!>`, `<!~`, `~=>`, `<=~`
    stream_expression: ($) =>
      choice(
        prec.left(
          PREC.stream,
          seq(
            field("left", choice($.stream_expression, $._operation)),
            field("operator", choice("~>", "~?>", "~!>", "~=>")),
            field("right", $._operation),
          ),
        ),
        prec.right(
          PREC.stream,
          seq(
            field("left", $._operation),
            field("operator", choice("<~", "<?~", "<!~", "<=~")),
            field("right", choice($.stream_expression, $._operation)),
          ),
        ),
      ),

    error_propagate: ($) =>
      prec.left(PREC.postfix, seq(field("value", $._operation), "!")),

    error_coalesce: ($) =>
      prec.right(
        PREC.error_coalesce,
        seq(field("left", $._operation), "!!", field("right", $._operation)),
      ),

    channel_send: ($) =>
      prec.right(
        PREC.channel_send,
        seq(
          field("channel", $._operation),
          field("operator", choice("<-", "<?-")),
          field("value", $._operation),
        ),
      ),

    channel_recv: ($) =>
      prec(
        PREC.unary,
        seq(
          field("operator", choice("<-", "<?-")),
          field("channel", $._operation),
        ),
      ),

    binary_expression: ($) => {
      /** @type {[number, Rule, 'left' | 'right'][]} */
      const table = [
        [
          PREC.compose,
          choice(
            alias(seq(">", token.immediate(">")), ">>"),
            alias(seq("<", token.immediate("<")), "<<"),
            "?>",
            "<?",
            "!>",
            "<!",
          ),
          "left",
        ],
        [PREC.coalesce, "??", "right"],
        [PREC.implies, "implies", "right"],
        [PREC.or, "||", "left"],
        [PREC.and, "&&", "left"],
        [PREC.equality, choice("==", "!="), "left"],
        [PREC.comparison, choice("<", "<=", ">", ">="), "left"],
        [PREC.additive, choice("+", "-"), "left"],
        [PREC.multiplicative, choice("*", "/", "%"), "left"],
        [PREC.channel_merge, "|", "left"],
        [PREC.channel_join, "&", "left"],
      ];
      return choice(
        ...table.map(([precedence, operator, assoc]) =>
          prec[assoc](
            precedence,
            seq(
              field("left", $._operation),
              field("operator", operator),
              field("right", $._operation),
            ),
          ),
        ),
      );
    },

    is_expression: ($) =>
      prec.left(
        PREC.is,
        seq(field("left", $._operation), "is", field("pattern", $._pattern)),
      ),

    // a..b  a..=b  a..  ..b  ..=b  (the infix forms don't continue a line)
    range_expression: ($) =>
      choice(
        prec.left(
          PREC.range,
          seq(
            field("start", $._operation),
            field(
              "operator",
              choice(
                alias($._infix_dotdot, ".."),
                alias($._infix_dotdoteq, "..="),
              ),
            ),
            optional(field("end", $._operation)),
          ),
        ),
        prec.right(
          PREC.range,
          seq(
            field("operator", $._range_op),
            optional(field("end", $._operation)),
          ),
        ),
      ),
    _range_op: (_) => choice("..", "..="),

    unary_expression: ($) =>
      prec(
        PREC.unary,
        seq(
          field("operator", choice("-", "!")),
          field("operand", $._operation),
        ),
      ),

    call_expression: ($) =>
      prec.left(
        PREC.postfix,
        seq(
          field("function", $._operation),
          optional("?."),
          field("arguments", $.arguments),
        ),
      ),
    arguments: ($) => seq("(", commaSep($._expression), ")"),

    member_expression: ($) =>
      prec.left(
        PREC.postfix,
        seq(
          field("object", $._operation),
          choice(".", "?."),
          field("property", $.member),
        ),
      ),
    member: ($) =>
      choice(
        $.identifier,
        $.type_identifier,
        $.raw_name,
        $.color,
        alias(choice(...KEYWORDS), $.identifier),
      ),

    index_expression: ($) =>
      prec.left(
        PREC.postfix,
        seq(
          field("object", $._operation),
          choice(alias($._index_lbrack, "["), seq("?.", "[")),
          field("index", $._expression),
          "]",
        ),
      ),

    // ==========================================================================
    // Primary expressions
    // ==========================================================================
    _primary: ($) =>
      choice(
        $.integer,
        $.float,
        $.string,
        $.boolean,
        $.none,
        $.unit,
        $.color,
        $.identifier,
        $.type_identifier,
        $.placeholder,
        $.sequence,
        $.comprehension,
        $.record,
        $.record_update,
        $.block,
        $.macro_call,
        $.if_expression,
        $.when_expression,
        $.match_expression,
        $.select_expression,
        $.given_expression,
        $.for_expression,
        $.lambda,
        $.tuple,
        $.parenthesized_expression,
        $.ui_element,
      ),

    tuple: ($) =>
      seq(
        "(",
        $._expression,
        ",",
        repeat(seq($._expression, ",")),
        optional($._expression),
        ")",
      ),

    parenthesized_expression: ($) => seq("(", $._expression, ")"),
    placeholder: (_) => "_",
    boolean: (_) => choice("true", "false"),
    none: (_) => "None",

    sequence: ($) => seq("[", commaSep($._expression), "]"),
    comprehension: ($) =>
      seq("[", field("value", $._expression), "for", $.for_head, "]"),

    lambda: ($) =>
      seq(
        optional("co"),
        field("parameters", $.lambda_parameters),
        "->",
        field("body", $._expression),
      ),
    lambda_parameter: ($) =>
      seq(
        choice($.identifier, $.lambda_tuple_pattern, $.lambda_record_pattern),
        optional(seq(":", field("type", $._type))),
      ),

    lambda_parameters: ($) => seq("(", commaSep($.lambda_parameter), ")"),

    lambda_tuple_pattern: ($) =>
      seq(
        "(",
        lambdaTupleElem($),
        ",",
        repeat(seq(lambdaTupleElem($), ",")),
        optional(lambdaTupleElem($)),
        ")",
      ),

    lambda_record_pattern: ($) =>
      seq("{", commaSep(choice($.lambda_field_pattern, $.rest_pattern)), "}"),

    lambda_field_pattern: ($) =>
      seq(
        field("name", $.identifier),
        optional(
          seq(
            ":",
            field(
              "pattern",
              choice(
                $.identifier,
                $.wildcard_pattern,
                $.lambda_tuple_pattern,
                $.lambda_record_pattern,
              ),
            ),
          ),
        ),
      ),

    // `{` starts a record when it is followed by `}`, `...`, `name :` or
    // `name ,`; a record update for `name.path |`; otherwise a block. So `{ x }`
    // is a block and `{ x, }` is a record with one punned entry.
    record: ($) =>
      seq(
        "{",
        optional(
          choice(
            seq(
              choice($.record_pair, $.record_spread),
              repeat(seq(",", $._record_entry)),
              optional(","),
            ),
            seq(
              $.record_pun,
              ",",
              optional(
                seq(
                  $._record_entry,
                  repeat(seq(",", $._record_entry)),
                  optional(","),
                ),
              ),
            ),
          ),
        ),
        "}",
      ),
    _record_entry: ($) => choice($.record_pair, $.record_pun, $.record_spread),
    record_pair: ($) =>
      seq(field("key", $.identifier), ":", field("value", $._expression)),
    record_pun: ($) => field("name", $.identifier),
    record_spread: ($) => seq("...", $._expression),

    record_update: ($) =>
      seq("{", field("record", $.path), "|", commaSep1Update($), "}"),
    path: ($) => seq($.identifier, repeat(seq(".", $.member))),
    update_entry: ($) =>
      seq(
        field("path", $.path),
        field("operator", choice(":", "+=", "-=", "*=", "/=", "%=")),
        field("value", $._expression),
      ),

    block: ($) => seq("{", repeat($._statement), "}"),

    _statement: ($) =>
      choice(
        $.defer_block,
        $.let_binding,
        $.redefinition,
        $.set_rule,
        $.static_assert,
        $._expression,
      ),

    // ==========================================================================
    // Control flow
    // ==========================================================================
    if_expression: ($) =>
      seq(
        "if",
        field("condition", $._expression),
        field("consequence", $.block),
        "else",
        field("alternative", choice($.if_expression, $.block)),
      ),
    when_expression: ($) =>
      seq("when", field("condition", $._expression), field("body", $.block)),

    match_expression: ($) =>
      seq(
        "match",
        field("value", $._expression),
        "{",
        repeat1(seq($.match_arm, optional(","))),
        "}",
      ),
    match_arm: ($) =>
      seq(
        field("pattern", $._pattern),
        optional(seq("if", field("guard", $._expression))),
        "->",
        field("value", $._expression),
      ),

    for_expression: ($) =>
      seq(
        "for",
        $.for_head,
        optional(
          seq(
            "fold",
            field("accumulator", $.identifier),
            "=",
            field("initial", $._expression),
          ),
        ),
        "->",
        field("body", $._expression),
      ),
    // for i in xs · for i, x in xs · for _, x in xs   (Go rules)
    for_head: ($) =>
      seq(
        field("index", choice($.identifier, $.placeholder)),
        optional(seq(",", field("element", $._pattern))),
        "in",
        field("iterable", $._expression),
        optional(seq("if", field("guard", $._expression))),
      ),

    // ==========================================================================
    // Patterns
    // ==========================================================================
    _pattern: ($) =>
      choice(
        $.wildcard_pattern,
        $.identifier,
        $.none,
        $.variant_pattern,
        $.record_pattern,
        $.tuple_pattern,
        $.range_pattern,
        $.literal_pattern,
      ),

    tuple_pattern: ($) =>
      seq(
        "(",
        $._pattern,
        ",",
        repeat(seq($._pattern, ",")),
        optional($._pattern),
        ")",
      ),

    wildcard_pattern: (_) => "_",
    variant_pattern: ($) =>
      seq(
        field("name", $.type_identifier),
        optional(seq("(", field("payload", $._pattern), ")")),
      ),
    record_pattern: ($) =>
      seq(
        optional(field("type", $.type_identifier)),
        "{",
        commaSep($._field_pattern),
        "}",
      ),
    _field_pattern: ($) => choice($.field_pattern, $.rest_pattern),
    field_pattern: ($) =>
      seq(
        field("name", $.identifier),
        optional(seq(":", field("pattern", $._pattern))),
      ),
    rest_pattern: ($) => seq("...", optional($.identifier)),

    literal_pattern: ($) => choice($._signed_literal, $.string, $.boolean),
    _signed_literal: ($) =>
      seq(optional("-"), choice($.integer, $.float, $.unit, $.color)),

    range_pattern: ($) =>
      choice(
        seq($._range_end, $._range_op, optional($._range_end)),
        seq($._range_op, $._range_end),
      ),
    _range_end: ($) => $._signed_literal,

    select_expression: ($) =>
      seq("select", "{", repeat1(seq($.select_arm, optional(","))), "}"),
    select_arm: ($) =>
      seq(
        choice(
          $.placeholder,
          seq(
            optional(seq(field("binding", $.identifier), "=")),
            choice($.channel_recv, $.channel_send),
          ),
        ),
        "->",
        field("value", $._expression),
      ),

    // ==========================================================================
    // UI elements
    // ==========================================================================
    ui_element: ($) =>
      seq(
        optional($._directives),
        "#",
        field("name", $.identifier),
        optional(field("arguments", $.element_arguments)),
        optional(field("children", $.element_children)),
      ),
    element_arguments: ($) =>
      seq(
        "(",
        optional(
          choice(
            seq(
              $.element_id,
              optional(seq(",", sep1($._ui_argument), optional(","))),
            ),
            seq(sep1($._ui_argument), optional(",")),
          ),
        ),
        ")",
      ),
    // `#button(:my-button, fill: red)`
    element_id: ($) => seq(":", field("name", $.identifier)),
    _ui_argument: ($) =>
      choice($.named_argument, $.spread_argument, $._expression),
    named_argument: ($) =>
      seq(field("name", $.identifier), ":", field("value", $._expression)),
    spread_argument: ($) => seq("...", $._expression),
    element_children: ($) => seq("{", repeat($._statement), "}"),

    // ==========================================================================
    // Lexical
    // ==========================================================================
    // kebab-case: `a-b` is ONE name, `x-1` is `x` minus `1`.
    identifier: (_) => /[a-z_][A-Za-z0-9_]*(-[0-9]*[A-Za-z_][A-Za-z0-9_]*)*/,
    type_identifier: (_) => /[A-Z][A-Za-z0-9_]*/,
    raw_name: (_) => /`[^`\r\n]+`/,

    integer: (_) => /[0-9]+/,
    float: (_) => /[0-9]+\.[0-9]+/,
    // px, %, fr: the suffix always wins (`10%3` is `10%` `3`)
    unit: (_) => token(prec(2, /[0-9]+(\.[0-9]+)?(px|%|fr)/)),

    color: (_) => choice(...COLORS),

    string: ($) =>
      seq(
        '"',
        repeat(choice($.string_content, $.escape_sequence, $.interpolation)),
        '"',
      ),
    string_content: (_) => token.immediate(prec(1, /[^"\\{\r\n]+/)),
    escape_sequence: (_) => token.immediate(prec(1, /\\[nt"\\{}]/)),
    interpolation: ($) =>
      seq(token.immediate("{"), field("value", $._expression), "}"),
  },
});

/** @param {GrammarSymbols<string>} $ */
function commaSep1Update($) {
  return seq(sep1($.update_entry), optional(","));
}
