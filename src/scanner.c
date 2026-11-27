// External scanner for Kura.
//
// Kura has no statement terminators, so a few tokens only continue the line
// before them when they sit on the same line:
//
//   - `[` after an expression indexes it; at the start of a line it begins a
//     Seq (a new expression), and
//   - `..` / `..=` after an expression is a range; at the start of a line it
//     begins a prefix range (a new match arm, for instance).
//
// The scanner only claims those tokens when no newline (or comment) lies between
// them and the previous token. Otherwise it declines and the ordinary lexer
// reads `[` / `..` / `..=` as the start of something new.

#include "tree_sitter/parser.h"

enum TokenType {
  INDEX_LBRACK,
  INFIX_DOTDOT,
  INFIX_DOTDOTEQ,
};

void* tree_sitter_kura_external_scanner_create(void) {
  return NULL;
}

void tree_sitter_kura_external_scanner_destroy(void* payload) {
  (void)payload;
}

unsigned tree_sitter_kura_external_scanner_serialize(void* payload, char* buffer) {
  (void)payload;
  (void)buffer;
  return 0;
}

void tree_sitter_kura_external_scanner_deserialize(void* payload, const char* buffer, unsigned length) {
  (void)payload;
  (void)buffer;
  (void)length;
}

static inline bool is_space(int32_t c) {
  return c == ' ' || c == '\t' || c == '\r' || c == '\n' || c == '\f' || c == '\v';
}

bool tree_sitter_kura_external_scanner_scan(void* payload, TSLexer* lexer, const bool* valid_symbols) {
  (void)payload;

  if (!valid_symbols[INDEX_LBRACK] && !valid_symbols[INFIX_DOTDOT] && !valid_symbols[INFIX_DOTDOTEQ])
    return false;

  // Skip whitespace, remembering whether the gap crossed a line.
  bool newline = false;
  while (is_space(lexer->lookahead)) {
    if (lexer->lookahead == '\n')
      newline = true;
    lexer->advance(lexer, true);
  }

  // A `//` comment runs to the end of its line, so it counts as a line break.
  // (A lone `/` is not ours: decline and let the ordinary lexer have it.)
  if (lexer->lookahead == '/')
    return false;

  if (newline)
    return false;

  if (lexer->lookahead == '[') {
    if (!valid_symbols[INDEX_LBRACK])
      return false;
    lexer->advance(lexer, false);
    lexer->mark_end(lexer);
    lexer->result_symbol = INDEX_LBRACK;
    return true;
  }

  if (lexer->lookahead == '.') {
    if (!valid_symbols[INFIX_DOTDOT] && !valid_symbols[INFIX_DOTDOTEQ])
      return false;
    lexer->advance(lexer, false);
    if (lexer->lookahead != '.')
      return false;  // a member access: `.`
    lexer->advance(lexer, false);
    lexer->mark_end(lexer);  // `..` ends here unless an `=` follows
    if (lexer->lookahead == '.')
      return false;  // `...` is a spread
    if (lexer->lookahead == '=' && valid_symbols[INFIX_DOTDOTEQ]) {
      lexer->advance(lexer, false);
      lexer->mark_end(lexer);
      lexer->result_symbol = INFIX_DOTDOTEQ;
      return true;
    }
    if (!valid_symbols[INFIX_DOTDOT])
      return false;
    lexer->result_symbol = INFIX_DOTDOT;
    return true;
  }

  return false;
}
