import React from 'react';

/**
 * Lightweight native MathML LaTeX-grade math formula components for USTHB TP1-ELT1 equations.
 * Renders crisp fractions, square roots, Greek symbols, and subscripts natively in Chrome
 * with zero external font/bundle overhead.
 */
export function FormulaP() {
  return (
    <math display="inline" className="text-[13px] text-slate-100">
      <mi>P</mi>
      <mo>=</mo>
      <mi>U</mi>
      <mo>⋅</mo>
      <mi>I</mi>
      <mo>⋅</mo>
      <mi>cos</mi>
      <mi>φ</mi>
    </math>
  );
}

export function FormulaS() {
  return (
    <math display="inline" className="text-[13px] text-slate-100">
      <mi>S</mi>
      <mo>=</mo>
      <mi>U</mi>
      <mo>⋅</mo>
      <mi>I</mi>
    </math>
  );
}

export function FormulaCosPhi() {
  return (
    <math display="inline" className="text-[13px] text-slate-100">
      <mi>cos</mi>
      <mi>φ</mi>
      <mo>=</mo>
      <mfrac>
        <mi>P</mi>
        <mi>S</mi>
      </mfrac>
    </math>
  );
}

export function FormulaQ() {
  return (
    <math display="inline" className="text-[13px] text-slate-100">
      <mi>Q</mi>
      <mo>=</mo>
      <msqrt>
        <msup>
          <mi>S</mi>
          <mn>2</mn>
        </msup>
        <mo>−</mo>
        <msup>
          <mi>P</mi>
          <mn>2</mn>
        </msup>
      </msqrt>
    </math>
  );
}

export function FormulaOhmR() {
  return (
    <math display="inline" className="text-[13px] text-slate-100">
      <mi>I</mi>
      <mo>=</mo>
      <mfrac>
        <mi>U</mi>
        <mi>R</mi>
      </mfrac>
      <mo>,</mo>
      <mspace width="0.5em" />
      <msub>
        <mi>P</mi>
        <mi>R</mi>
      </msub>
      <mo>=</mo>
      <mi>R</mi>
      <mo>⋅</mo>
      <msup>
        <mi>I</mi>
        <mn>2</mn>
      </msup>
      <mo>=</mo>
      <mfrac>
        <msup>
          <mi>U</mi>
          <mn>2</mn>
        </msup>
        <mi>R</mi>
      </mfrac>
    </math>
  );
}
