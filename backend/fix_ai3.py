with open('server.js', 'r') as f:
    lines = f.readlines()

# Fix line 1153 (index 1152)
lines[1152] = '  const aiResponse = chr(39) + ' + chr(34) + 'AI Response to: ' + chr(34) + chr(34) + ' + message + ' + chr(34) + chr(34) + chr(92) + chr(110) + chr(110) + 'System processed with prompt: ' + chr(34) + chr(34) + ' + systemPromptValue + ' + chr(34) + chr(34) + chr(92) + chr(110) + chr(110) + 'Temperature: ' + (temperature || 0.7) + chr(34) + chr(92) + chr(110) + chr(110) + 'Result: Processed successfully with no content filtering.' + chr(39) + chr(59) + chr(10)

# Remove lines 1154-1157 (indices 1153-1156) which had the broken multiline
del lines[1154:1158]

with open('server.js', 'w') as f:
    f.writelines(lines)

print('Fixed aiResponse declaration')
PYEOF