import re
import sys

path = r'c:\Users\efeaz\OneDrive\Desktop\Auth-Gates\Auth-Gates-CTF\src\panel\src\App.tsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# We want to delete from the start of the old Audit Logs block down to the plugin-intelligence case.
# Note the duplicate ctf and plugin entries in the original file.

print(f"Content length: {len(content)}")

# The successful replacement injected this:
# ) :
#                                              {/* Audit Logs */}
# We need to find this part and replace it with just the next case branch.

# Let's find exactly what to delete
search_start = ') :\n                                             {/* Audit Logs */}'
search_end = ') : (activeView as string) === \'plugin-intelligence\' ? ('

# Because I might have carriage returns, I'll use regex with \s*
pattern = re.compile(r'\) :\s+\{/\* Audit Logs \*/\}.*?\</motion\.div\>\s+\) : \(activeView as string\) === \'plugin-intelligence\' \? \(', re.DOTALL)
new_content, count = pattern.subn(') : (activeView as string) === \"plugin-intelligence\" ? (', content)

print(f"Replacements made: {count}")

# Cleanup duplicate CTF case if it exists
pattern_ctf = re.compile(r'\) : \(activeView as string\) === \'ctf\' \? \(.*?\</motion\.div\>\s+\) : \(activeView as string\) === \'ctf\' \? \(', re.DOTALL)
new_content, count_ctf = pattern_ctf.subn(') : (activeView as string) === \"ctf\" ? (', new_content)
print(f"CTF duplicates cleaned: {count_ctf}")

# Cleanup duplicate Plugin cases
pattern_plugin = re.compile(r'\) : \(activeView as string\) === \'plugin-intelligence\' \? \(.*?\</motion\.div\>\s+\) : \(activeView as string\) === \'plugin-intelligence\' \? \(', re.DOTALL)
new_content, count_plugin = pattern_plugin.subn(') : (activeView as string) === \"plugin-intelligence\" ? (', new_content)
print(f"Plugin duplicates cleaned: {count_plugin}")

# Also add the TacticalOverlay before the last closing div.
if '<TacticalOverlay />' not in new_content:
    new_content = new_content.replace('      `}} />\n        </div>\n    );\n};\n\nexport default App;', '      `}} />\n            <TacticalOverlay />\n        </div>\n    );\n};\n\nexport default App;')

with open(path, 'w', encoding='utf-8') as f:
    f.write(new_content)
print('Cleanup complete.')
