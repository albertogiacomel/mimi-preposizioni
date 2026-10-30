import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PREPOSITIONS,
  PREPOSITION_KEYS,
  createInitialState,
  pickRandomPreposition,
  validateAnswer
} from '../src/core.ts';
import { normalizeForSpeech } from '../src/audio.ts';

test('Tutte le 7 preposizioni richieste sono definite', () => {
  const expected = ['on', 'in', 'under', 'in front of', 'behind', 'next to', 'between'];
  assert.equal(PREPOSITION_KEYS.length, 7);
  for (const prep of expected) {
    assert.ok(PREPOSITION_KEYS.includes(prep), `Manca la preposizione: ${prep}`);
    const data = PREPOSITIONS[prep];
    assert.ok(data, `Dati assenti per ${prep}`);
    assert.ok(data.enWord, `Parola inglese assente per ${prep}`);
    assert.ok(data.itWord, `Parola italiana assente per ${prep}`);
    assert.ok(data.enSentence.includes(data.enWord), `Frase inglese non contiene la parola per ${prep}`);
    const baseItWord = data.itWord.split(' ')[0];
    assert.ok(data.itSentence.includes(baseItWord), `Frase italiana non contiene la parola per ${prep}`);
    assert.ok(data.posClass.startsWith('pos-'), `Classe CSS posizione errata per ${prep}`);
  }
});

test('Validazione risposte corrette e incorrette', () => {
  assert.equal(validateAnswer('on', 'on'), true);
  assert.equal(validateAnswer('ON', 'on'), true);
  assert.equal(validateAnswer('  in  ', 'in'), true);
  assert.equal(validateAnswer('under', 'on'), false);
  assert.equal(validateAnswer('behind', 'next to'), false);
  assert.equal(validateAnswer('in front of', 'in front of'), true);
  assert.equal(validateAnswer('between', 'between'), true);
});

test('Generazione turno casuale con esclusione', () => {
  for (let i = 0; i < 20; i++) {
    const picked = pickRandomPreposition('on');
    assert.notEqual(picked, 'on');
    assert.ok(PREPOSITION_KEYS.includes(picked));
  }
});

test('Stato iniziale del gioco', () => {
  const state = createInitialState();
  assert.equal(state.mode, 'explore');
  assert.equal(state.currentPrep, 'on');
  assert.equal(state.stars, 0);
  assert.equal(state.targetPrep, null);
});

test('Normalizzazione vocale inglese e italiana per evitare lo spelling delle lettere maiuscole', () => {
  assert.equal(normalizeForSpeech('The cat is ON the box!'), 'The cat is on the box!');
  assert.equal(normalizeForSpeech('The cat is IN the box!'), 'The cat is in the box!');
  assert.equal(normalizeForSpeech('The cat is UNDER the box!'), 'The cat is under the box!');
  assert.equal(normalizeForSpeech('The cat is IN FRONT OF the box!'), 'The cat is in front of the box!');
  assert.equal(normalizeForSpeech('Put Mimi ON the box!'), 'Put Mimi on the box!');
  assert.equal(normalizeForSpeech('ON'), 'on');
  assert.equal(normalizeForSpeech('IN'), 'in');
  assert.equal(normalizeForSpeech('Il gatto è SOPRA la scatola!'), 'Il gatto è sopra la scatola!');
  assert.equal(normalizeForSpeech('Where is Mimi?'), 'Where is Mimi?');
});
