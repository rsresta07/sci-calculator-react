import { useState, useEffect, useCallback, useRef } from 'react';
import * as math from 'mathjs';
import { Delete } from 'lucide-react';
import './App.css';

function App() {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState('');
  const [isScientific, setIsScientific] = useState(false);
  const [error, setError] = useState(false);
  const [isRadians, setIsRadians] = useState(true);
  const [isSecondFunc, setIsSecondFunc] = useState(false);
  const [isHyperbolic, setIsHyperbolic] = useState(false);
  const [memory, setMemory] = useState(0);
  const [lastAnswer, setLastAnswer] = useState(0);

  const inputRef = useRef(null);

  const handleInput = useCallback((value) => {
    if (error) {
      setInput(value);
      setError(false);
    } else {
      setInput((prev) => prev + value);
    }
  }, [error]);

  const clear = useCallback(() => {
    setInput('');
    setHistory('');
    setError(false);
  }, []);

  const deleteLast = useCallback(() => {
    if (error) {
      clear();
      return;
    }
    setInput((prev) => prev.slice(0, -1));
  }, [clear, error]);

  const calculate = useCallback(() => {
    if (!input) return;
    
    try {
      // Replace some display symbols with mathjs friendly symbols
      let expression = input
        .replace(/π/g, 'pi')
        .replace(/×/g, '*')
        .replace(/÷/g, '/');

      // Add math.js custom evaluation or pre-processing for DEGREES if needed
      // Math.js expects radians. We can pre-process sin, cos, tan by appending ` deg` if in degree mode
      if (!isRadians) {
        // Regex to find trig functions with arguments, simple replacement.
        // For a full implementation, using math.js custom functions or explicit conversion is safer.
        // We'll replace sin(x) -> sin(unit(x, 'deg')) for the user input if not using a custom math obj
        // Because of the complexity of matching nested parenthesis, it's easier to evaluate first,
        // but mathjs natively supports "deg" in string "sin(45 deg)". 
        // We'll add custom trig functions into the scope instead for safety.
      }
      
      const scope = {
        ans: lastAnswer,
      };
      if (!isRadians) {
            // Override trig functions for degree mode
            scope.sin = (x) => math.sin(math.unit(x, 'deg'));
            scope.cos = (x) => math.cos(math.unit(x, 'deg'));
            scope.tan = (x) => math.tan(math.unit(x, 'deg'));
            scope.asin = (x) => math.asin(x).toNumber('deg');
            scope.acos = (x) => math.acos(x).toNumber('deg');
            scope.atan = (x) => math.atan(x).toNumber('deg');
      } else {
            scope.sin = math.sin;
            scope.cos = math.cos;
            scope.tan = math.tan;
            scope.asin = math.asin;
            scope.acos = math.acos;
            scope.atan = math.atan;
      }
      
      const res = math.evaluate(expression, scope);
      
      // Handle floating point precision issues nicely
      let formattedRes = res;
      if (typeof res === 'number') {
        formattedRes = math.format(res, { precision: 14 });
      }
      
      // Handle edge cases like division by zero
      if (res === Infinity || res === -Infinity || (typeof res === 'number' && isNaN(res))) {
          throw new Error("Math Error");
      }

      const resultStr = formattedRes.toString();
      setHistory(input.replace(/\*/g, '×').replace(/\//g, '÷') + ' =');
      setInput(resultStr);
      if (typeof res === 'number' && !isNaN(res)) {
        setLastAnswer(res);
      }
      setError(false);
    } catch {
      setError(true);
    }
  }, [input, isRadians, lastAnswer]);

  const handleMemory = useCallback((action) => {
      let currentVal = 0;
      try {
          if (input && !error) {
             currentVal = Number(math.evaluate(input.replace(/π/g, 'pi').replace(/×/g, '*').replace(/÷/g, '/')));
          }
      } catch {
          // ignore, use 0
      }

      switch (action) {
          case 'MC':
              setMemory(0);
              break;
          case 'MR':
              handleInput(memory.toString());
              break;
          case 'M+':
              setMemory(prev => prev + currentVal);
              break;
          case 'M-':
              setMemory(prev => prev - currentVal);
              break;
          case 'MS':
              setMemory(currentVal);
              break;
      }
  }, [input, error, memory, handleInput]);

  const handleSignToggle = useCallback(() => {
    if (error) {
      clear();
      return;
    }
    // Simple sign toggle for numbers, or append negative sign for expressions
    if (!isNaN(input) && input !== '') {
      setInput((prev) => (prev.startsWith('-') ? prev.slice(1) : '-' + prev));
    } else if (input === '') {
      setInput('-');
    } else {
      // Append negative sign wrapped in parens for safety in expressions
      setInput((prev) => prev + '(-');
    }
  }, [input, error, clear]);

  const handlePercentage = useCallback(() => {
    if (error) {
      clear();
      return;
    }
    try {
      if (input !== '') {
        // Evaluate the current expression and divide by 100
        const currentVal = math.evaluate(input.replace(/π/g, 'pi').replace(/×/g, '*').replace(/÷/g, '/'));
        setInput((currentVal / 100).toString());
      }
    } catch {
      // if it can't be evaluated cleanly, just append /100
      setInput((prev) => prev + '/100');
    }
  }, [input, error, clear]);

  const handleScientific = useCallback((func) => {
    if (error) {
      setInput('');
      setError(false);
    }
    
    // Functions that wrap with parenthesis
    if (['sin(', 'cos(', 'tan(', 'asin(', 'acos(', 'atan(', 'sinh(', 'cosh(', 'tanh(', 'asinh(', 'acosh(', 'atanh(', 'log(', 'log2(', 'ln(', 'sqrt(', 'cbrt(', 'abs(', 'combinations(', 'permutations(', '(', ')'].includes(func)) {
      if (func === 'ln(') {
        setInput((prev) => prev + 'log('); // math.js uses log(x) for natural log, log10(x) for base 10
      } else if (func === 'log(') {
        setInput((prev) => prev + 'log10(');
      } else {
        setInput((prev) => prev + func);
      }
    } 
    // Constants
    else if (func === 'pi') {
      setInput((prev) => prev + 'π');
    } else if (func === 'e') {
      setInput((prev) => prev + 'e');
    } 
    // Operators
    else if (func === '^') {
      setInput((prev) => prev + '^');
    } else if (func === '!') {
      setInput((prev) => prev + '!');
    } else if (func === 'x^2') {
      setInput((prev) => prev + '^2');
    } else if (func === 'x^3') {
      setInput((prev) => prev + '^3');
    } else if (func === '10^x') {
      setInput((prev) => prev + '10^');
    } else if (func === 'e^x') {
      setInput((prev) => prev + 'e^');
    } else if (func === '1/x') {
      setInput((prev) => prev + '1/'); // Simple reciprocal
    } else if (func === 'mod') {
      setInput((prev) => prev + ' mod ');
    } else if (func === 'EE') {
      setInput((prev) => prev + 'e');
    } else if (func === 'ans') {
      setInput((prev) => prev + 'ans');
    } else if (func === ',') {
      setInput((prev) => prev + ',');
    }
  }, [error]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't capture keys if user might be typing somewhere else, 
      // though we don't have inputs here.
      const key = e.key;

      if (/[0-9.+*/()^!-]/.test(key)) {
        e.preventDefault();
        handleInput(key);
      } else if (key === 'Enter' || key === '=') {
        e.preventDefault();
        calculate();
      } else if (key === 'Backspace') {
        e.preventDefault();
        deleteLast();
      } else if (key === 'Escape') {
        e.preventDefault();
        clear();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleInput, calculate, deleteLast, clear]);

  useEffect(() => {
    if (inputRef.current) {
        inputRef.current.scrollLeft = inputRef.current.scrollWidth;
    }
  }, [input]);

  const displayInput = input.replace(/\*/g, '×').replace(/\//g, '÷');
  const displayHistory = history.replace(/\*/g, '×').replace(/\//g, '÷');

  return (
    <div className={`calculator-container ${isScientific ? 'sci-mode-active' : ''}`}>
      <div className="top-controls">
        <button 
          className="sci-mode-toggle"
          onClick={() => setIsScientific(!isScientific)}
        >
          {isScientific ? 'Basic Mode' : 'Scientific Mode'}
        </button>
        {isScientific && (
          <div className="sci-toggles">
            <button 
                className={`toggle-btn ${!isRadians ? 'active' : ''}`}
                onClick={() => setIsRadians(!isRadians)}
            >
                {isRadians ? 'RAD' : 'DEG'}
            </button>
            <button 
                className={`toggle-btn ${isSecondFunc ? 'active' : ''}`}
                onClick={() => setIsSecondFunc(!isSecondFunc)}
            >
                2nd
            </button>
            <button 
                className={`toggle-btn ${isHyperbolic ? 'active' : ''}`}
                onClick={() => setIsHyperbolic(!isHyperbolic)}
            >
                HYP
            </button>
          </div>
        )}
      </div>

      <div className="calc-screen">
        <div className="calc-history">{displayHistory}</div>
        <div 
            className={`calc-input ${error ? 'error-text' : ''}`}
            ref={inputRef}
        >
            {error ? 'Error' : (displayInput || '0')}
        </div>
        {memory !== 0 && <div className="memory-indicator">M</div>}
      </div>

      {isScientific && (
        <div className="memory-panel">
            <button className="calc-btn mem-btn" onClick={() => handleMemory('MC')}>MC</button>
            <button className="calc-btn mem-btn" onClick={() => handleMemory('MR')}>MR</button>
            <button className="calc-btn mem-btn" onClick={() => handleMemory('M+')}>M+</button>
            <button className="calc-btn mem-btn" onClick={() => handleMemory('M-')}>M-</button>
            <button className="calc-btn mem-btn" onClick={() => handleMemory('MS')}>MS</button>
        </div>
      )}

      <div className="keypad-layout">
        {isScientific && (
          <div className="sci-panel">
          {/* Row 1 */}
          <button className="calc-btn sci-btn" onClick={() => handleScientific(isSecondFunc ? 'x^3' : 'x^2')}>
            {isSecondFunc ? <span>x<sup>3</sup></span> : <span>x<sup>2</sup></span>}
          </button>
          <button className="calc-btn sci-btn" onClick={() => handleScientific(isSecondFunc ? 'cbrt(' : 'sqrt(')}>
            {isSecondFunc ? '∛x' : '√x'}
          </button>
          <button className="calc-btn sci-btn" onClick={() => handleScientific(isSecondFunc ? 'e^x' : '10^x')}>
            {isSecondFunc ? <span>e<sup>x</sup></span> : <span>10<sup>x</sup></span>}
          </button>
          <button className="calc-btn sci-btn" onClick={() => handleScientific('^')}>
             <span>x<sup>y</sup></span>
          </button>
          <button className="calc-btn sci-btn" onClick={() => handleScientific('1/x')}>1/x</button>
          
          {/* Row 2 */}
          <button
            className="calc-btn sci-btn"
            onClick={() => {
              const fn = isHyperbolic
                ? (isSecondFunc ? 'asinh(' : 'sinh(')
                : (isSecondFunc ? 'asin(' : 'sin(');
              handleScientific(fn);
            }}
          >
            {isHyperbolic
              ? (isSecondFunc ? <span>sinh<sup>-1</sup></span> : 'sinh')
              : (isSecondFunc ? <span>sin<sup>-1</sup></span> : 'sin')}
          </button>
          <button
            className="calc-btn sci-btn"
            onClick={() => {
              const fn = isHyperbolic
                ? (isSecondFunc ? 'acosh(' : 'cosh(')
                : (isSecondFunc ? 'acos(' : 'cos(');
              handleScientific(fn);
            }}
          >
            {isHyperbolic
              ? (isSecondFunc ? <span>cosh<sup>-1</sup></span> : 'cosh')
              : (isSecondFunc ? <span>cos<sup>-1</sup></span> : 'cos')}
          </button>
          <button
            className="calc-btn sci-btn"
            onClick={() => {
              const fn = isHyperbolic
                ? (isSecondFunc ? 'atanh(' : 'tanh(')
                : (isSecondFunc ? 'atan(' : 'tan(');
              handleScientific(fn);
            }}
          >
            {isHyperbolic
              ? (isSecondFunc ? <span>tanh<sup>-1</sup></span> : 'tanh')
              : (isSecondFunc ? <span>tan<sup>-1</sup></span> : 'tan')}
          </button>
          <button className="calc-btn sci-btn" onClick={() => handleScientific('ln(')}>ln</button>
          <button className="calc-btn sci-btn" onClick={() => handleScientific(isSecondFunc ? 'log2(' : 'log(')}>
            {isSecondFunc ? <span>log<sub>2</sub></span> : 'log'}
          </button>

          {/* Row 3 */}
          <button className="calc-btn sci-btn" onClick={() => handleScientific('(')}>(</button>
          <button className="calc-btn sci-btn" onClick={() => handleScientific(')')}>)</button>
          <button className="calc-btn sci-btn" onClick={() => handleScientific('!')}>n!</button>
          <button className="calc-btn sci-btn" onClick={() => handleScientific('abs(')}>|x|</button>
          <button className="calc-btn sci-btn" onClick={handlePercentage}>%</button>

          {/* Row 4 */}
          <button className="calc-btn sci-btn" onClick={() => handleScientific('pi')}>π</button>
          <button className="calc-btn sci-btn" onClick={() => handleScientific('e')}>e</button>
          <button className="calc-btn sci-btn" onClick={() => handleScientific('EE')}>EE</button>
          <button className="calc-btn sci-btn" onClick={() => handleScientific('mod')}>mod</button>
          <button className="calc-btn sci-btn" onClick={() => handleScientific('ans')}>Ans</button>

          {/* Row 5 */}
          <button className="calc-btn sci-btn" onClick={() => handleScientific(isSecondFunc ? 'permutations(' : 'combinations(')}>
            {isSecondFunc ? 'nPr' : 'nCr'}
          </button>
          <button className="calc-btn sci-btn" onClick={() => handleScientific(',')}>,</button>
          <button className="calc-btn sci-btn" style={{ gridColumn: 'span 3' }} onClick={() => handleInput(math.random().toFixed(6))}>rand</button>
        </div>
        )}

        <div className="calc-buttons">
        <button className="calc-btn clear" onClick={clear}>AC</button>
        <button className="calc-btn function" onClick={deleteLast}>
          <Delete size={24} />
        </button>
        <button className="calc-btn operator" onClick={() => handleInput('/')}>÷</button>
        <button className="calc-btn operator" onClick={() => handleInput('*')}>×</button>

        <button className="calc-btn" onClick={() => handleInput('7')}>7</button>
        <button className="calc-btn" onClick={() => handleInput('8')}>8</button>
        <button className="calc-btn" onClick={() => handleInput('9')}>9</button>
        <button className="calc-btn operator" onClick={() => handleInput('-')}>−</button>

        <button className="calc-btn" onClick={() => handleInput('4')}>4</button>
        <button className="calc-btn" onClick={() => handleInput('5')}>5</button>
        <button className="calc-btn" onClick={() => handleInput('6')}>6</button>
        <button className="calc-btn operator" onClick={() => handleInput('+')}>+</button>

        <button className="calc-btn" onClick={() => handleInput('1')}>1</button>
        <button className="calc-btn" onClick={() => handleInput('2')}>2</button>
        <button className="calc-btn" onClick={() => handleInput('3')}>3</button>
        <button className="calc-btn equals" style={{ gridRow: 'span 2' }} onClick={calculate}>=</button>

        <button className="calc-btn" onClick={handleSignToggle}>+/-</button>
        <button className="calc-btn" onClick={() => handleInput('0')}>0</button>
        <button className="calc-btn" onClick={() => handleInput('.')}>.</button>
        </div>
      </div>
    </div>
  );
}

export default App;
