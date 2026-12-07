with open('server.js', 'r') as f:
    lines = f.readlines()

# Find the start and end of the aiResponse declaration
start_line = None
end_line = None
for i, line in enumerate(lines):
    if 'const aiResponse' in line:
        start_line = i
    if start_line is not None and line.strip().startswith("');"):
        end_line = i
        break

print(f"aiResponse starts at line {start_line+1}, ends at line {end_line+1}")

# Print the current lines
for i in range(start_line, end_line+1):
    print(f'Line {i+1}: {repr(lines[i])}')

# Reconstruct the aiResponse declaration as a single line with proper escaping
new_ai_response = '  const aiResponse = \'AI Response to: \\"\' + message + \'\\"\\n\\nSystem processed with prompt: \\"\' + systemPromptValue + \'\\"\\nTemperature: \' + (temperature || 0.7) + \'\\n\\nResult: Processed successfully with no content filtering.\';\n'

# Replace lines start_line to end_line with the new single line
new_lines = lines[:start_line] + [new_ai_response] + lines[end_line+1:]

with open('server.js', 'w') as f:
    f.writelines(new_lines)

print('Fixed aiResponse declaration')
PYEOF