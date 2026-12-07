with open('server.js', 'r') as f:
    content = f.read()

# Find and fix all multiline string literals in JavaScript
# The pattern is: a string literal that spans multiple lines with actual newlines
# We need to replace actual newlines inside strings with \n escape sequences

import re

# Pattern to match multi-line strings: starts with ' and ends with ' but has newlines in between
# We need to be careful not to break normal code

# Let's find lines that start inside a string (continuation lines)
# These are lines that start with whitespace and text but are continuation of a string

result = []
in_multiline_string = False
string_quote = None

for line in content.split('\n'):
    stripped = line.strip()
    
    # Check if we're starting a string literal
    if not in_multiline_string:
        # Count single quotes on this line (excluding escaped ones)
        # Simple heuristic: if line contains a string that doesn't end on same line
        if stripped.startswith("const aiResponse") or stripped.startswith("const document") or stripped.startswith("const sensitivityText"):
            # Check if the string ends on this line
            s = stripped
            # Count unescaped single quotes
            count = 0
            i = 0
            while i < len(s):
                if s[i] == '\\':
                    i += 2
                    continue
                if s[i] == "'":
                    count += 1
                i += 1
            
            if count % 2 == 1:  # Odd number of quotes means string continues
                in_multiline_string = True
                result.append(line)
                continue
    
    if in_multiline_string:
        # We're inside a multiline string, replace actual newline with \n
        # But we need to keep the line content, just replace the newline at end
        # Check if the string ends on this line
        s = stripped
        count = 0
        i = 0
        while i < len(s):
            if s[i] == '\\':
                i += 2
                continue
            if s[i] == "'":
                count += 1
            i += 1
        
        if count % 2 == 1:  # Still odd, string continues
            # Replace trailing newline with \n and add +
            stripped_stripped = stripped.rstrip()
            if stripped_stripped.endswith("'"):
                # String ends on this line
                result.append(stripped_stripped + "';\n")
                in_multiline_string = False
            else:
                # String continues
                result.append(stripped_stripped + "' +\n")
        else:
            # String ended
            result.append(line + '\n')
            in_multiline_string = False
    else:
        result.append(line + '\n')

with open('server.js', 'w') as f:
    f.writelines(result)

print('Done fixing multiline strings')
PYEOF