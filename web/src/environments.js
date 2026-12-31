// The environments come from the compiler (gripeline.py's ENVIRONMENTS), so this names none.
// `unavailable` maps one that cannot run here at the moment to the reason.
export function classifyEnvironments(result,inventory,unavailable={}) {
  const requirements=[...new Set([...(result.requires??[]),...(result.commands??[])])];
  return Object.fromEntries(result.known_environments.map(environment=>{
    let reason;
    if(result.problems?.length)reason='Fix the static-check problems first';
    else if(result.environments?.length&&!result.environments.includes(environment))reason='Excluded by the diagram’s environment declaration';
    else reason=unavailable[environment];
    const tools=new Set([...inventory.common,...inventory.environments[environment]]),missing=requirements.filter(tool=>!tools.has(tool));
    return[environment,{status:reason?'unsupported':missing.length?'needs':'runs',missing,reason}];
  }));
}
