export interface GrammarError {
  offset: number;
  length: number;
  message: string;
  shortMessage: string;
  replacements: string[];
  ruleId: string;
  ruleDescription: string;
  category: string;
  categoryName: string;
  issueType: string;
  sentence: string;
  contextText: string;
  contextOffset: number;
  contextLength: number;
}

export interface LanguageToolMatch {
  message: string;
  shortMessage: string;
  offset: number;
  length: number;
  replacements: Array<{ value: string }>;
  context: {
    text: string;
    offset: number;
    length: number;
  };
  sentence: string;
  rule: {
    id: string;
    subId?: string;
    description: string;
    issueType: string;
    category: {
      id: string;
      name: string;
    };
    urls?: Array<{ value: string }>;
  };
}

export interface LanguageToolResponse {
  software: {
    name: string;
    version: string;
    buildDate: string;
    apiVersion: number;
    status: string;
    premium: boolean;
  };
  language: {
    name: string;
    code: string;
    detectedLanguage: {
      name: string;
      code: string;
      confidence?: number;
    };
  };
  matches: LanguageToolMatch[];
}

export class UsageExceededError extends Error {
  constructor(message?: string) {
    super(message || 'Grammar check usage limit exceeded');
    this.name = 'UsageExceededError';
  }
}

// LanguageTool's dictionary spell checkers, one per language: MORFOLOGIK_RULE_EN_US, HUNSPELL_RULE
// (Swedish, Danish), GERMAN_SPELLER_RULE, FR_SPELLING_RULE, … The composer's own spellchecker
// already underlines unknown words, so these would only duplicate it.
// FR_SPELLING_RULE is matched exactly: German grammar rules such as INF_VER_MOD_SPELLING_RULE and
// OLD_SPELLING_RULE share its suffix.
const DICTIONARY_SPELLING_RULE = /^(MORFOLOGIK_RULE_|HUNSPELL_)|_SPELLER_RULE$|^FR_SPELLING_RULE$/;

/**
 * Whether a LanguageTool match only reports a word missing from the dictionary. Matching on
 * `issueType === 'misspelling'` instead is too broad: LanguageTool gives that type to grammar
 * rules too, such as EN_A_VS_AN ("a honest man"), MODAL_OF ("could of"), YOUR_YOU_RE and IT_IS.
 */
export function isDictionarySpellingRule(ruleId: string): boolean {
  return DICTIONARY_SPELLING_RULE.test(ruleId);
}

export interface GrammarCheckBackend {
  check(text: string, messageId: string, language?: string): Promise<GrammarError[]>;
  isAvailable(): boolean;
  name: string;
}

export class LanguageToolBackend implements GrammarCheckBackend {
  name = 'LanguageTool';
  private language: string;
  private disabledRules: string[] = [];

  constructor() {
    this._readConfig();
  }

  private _readConfig() {
    this.language = (AppEnv.config.get('core.composing.grammarCheckLanguage') as string) || 'auto';

    const disabledRulesStr =
      (AppEnv.config.get('core.composing.grammarCheckDisabledRules') as string) || '';
    this.disabledRules = disabledRulesStr
      ? disabledRulesStr
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
  }

  refreshConfig() {
    this._readConfig();
  }

  addDisabledRule(ruleId: string) {
    if (!this.disabledRules.includes(ruleId)) {
      this.disabledRules.push(ruleId);
      AppEnv.config.set('core.composing.grammarCheckDisabledRules', this.disabledRules.join(','));
    }
  }

  isAvailable(): boolean {
    return true;
  }

  async check(text: string, messageId: string, language?: string): Promise<GrammarError[]> {
    this._readConfig();

    // De-Mailspring: query LanguageTool directly (public API by default) instead of
    // routing through Mailspring's identity-gated proxy — no account required. Advanced
    // users can point `core.composing.grammarCheckEndpoint` at a self-hosted instance.
    const endpoint =
      (AppEnv.config.get('core.composing.grammarCheckEndpoint') as string) ||
      'https://api.languagetool.org/v2/check';

    const params = new URLSearchParams();
    params.set('text', text);
    params.set('language', language || this.language || 'auto');
    if (this.disabledRules.length) {
      params.set('disabledRules', this.disabledRules.join(','));
    }

    let resp: Response;
    try {
      resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: params.toString(),
      });
    } catch (err) {
      throw new Error('Grammar check service is temporarily unavailable.');
    }
    // 429 = rate limited — surface as a transient error, caller will retry on next dirty check
    if (resp.status === 429) {
      throw new Error('Grammar check rate limit reached, please try again shortly.');
    }
    if (!resp.ok) {
      throw new Error('Grammar check service is temporarily unavailable.');
    }
    const data: LanguageToolResponse = await resp.json();

    const filtered = data.matches.filter((match) => !isDictionarySpellingRule(match.rule.id));

    return filtered.map((match) => ({
      offset: match.offset,
      length: match.length,
      message: match.message,
      shortMessage: match.shortMessage || '',
      replacements: match.replacements.map((r) => r.value),
      ruleId: match.rule.id,
      ruleDescription: match.rule.description,
      category: match.rule.category.id,
      categoryName: match.rule.category.name,
      issueType: match.rule.issueType,
      sentence: match.sentence,
      contextText: match.context.text,
      contextOffset: match.context.offset,
      contextLength: match.context.length,
    }));
  }
}
