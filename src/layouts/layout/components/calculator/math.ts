const formatter = new Intl.NumberFormat("vi-VN", { maximumSignificantDigits: 15 });

export function evaluateExpression(input: string) {
  const expression = input
    .trim()
    .replaceAll("×", "*")
    .replaceAll("÷", "/")
    .replaceAll("−", "-");
  const tokens = expression.match(/\d[\d.,]*|\S/g) ?? [];
  if (!tokens.length) return "";

  // Keep the last complete result visible while the next operand is being typed.
  if (/^[+\-*/]$/.test(tokens.at(-1)!)) tokens.pop();
  if (!tokens.length) return "";

  let sum = 0;
  let term = 0;
  let operator = "+";
  let index = 0;
  while (index < tokens.length) {
    let sign = 1;
    if (tokens[index] === "-" || tokens[index] === "+") {
      sign = tokens[index++] === "-" ? -1 : 1;
    }
    const digits = tokens[index++]?.replace(/[.,]/g, "");
    if (!digits) return "Biểu thức không hợp lệ";
    const value = sign * Number(digits);
    if (!Number.isFinite(value)) return "Biểu thức không hợp lệ";

    // Finish each product or quotient before adding it to the running sum.
    if (operator === "*" || operator === "/") {
      if (operator === "/" && value === 0) return "Không thể chia cho 0";
      term = operator === "*" ? term * value : term / value;
    } else {
      sum += term;
      term = operator === "-" ? -value : value;
    }
    if (index === tokens.length) break;
    operator = tokens[index++];
    if (!["+", "-", "*", "/"].includes(operator)) return "Biểu thức không hợp lệ";
  }
  const result = sum + term;
  if (!Number.isFinite(result)) return "Vượt giới hạn";
  return "= " + formatter.format(result);
}
