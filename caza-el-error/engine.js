const MAX_STEPS = 80

export function simulate(challenge, test, correction) {
  const values = { ...test.input }
  const trace = []
  let current = 0

  while (trace.length < MAX_STEPS && challenge.lines[current]) {
    const line = challenge.lines[current]
    const instruction = current === correction?.line
      ? line.options[correction.option]
      : line.original
    if (!instruction) break

    const result = instruction.run(values, current + 1)
    trace.push({ line: current + 1, code: instruction.code, values: { ...values } })
    if ('output' in result) {
      return {
        status: result.output === test.expected ? 'pass' : 'wrong',
        output: result.output,
        trace
      }
    }
    current = result.next
  }

  return { status: trace.length === MAX_STEPS ? 'loop' : 'unfinished', trace }
}

export function checkCorrection(challenge, correction) {
  const results = challenge.tests.map(test => simulate(challenge, test, correction))
  return { passed: results.every(result => result.status === 'pass'), results }
}
