
import yaml from 'js-yaml';

export type DataFormat = 'JSON' | 'CSV' | 'YAML' | 'Text' | 'TOON';

type ConversionResult = {
  converted: string;
  error?: string;
};


// --- TOON Conversion Logic ---

function encodeToon(data: any, indentLevel = 0): string {
  const indent = '  '.repeat(indentLevel);

  if (Array.isArray(data)) {
      // Array of primitives
      if (data.every(item => typeof item !== 'object' || item === null)) {
        return `${data.join(',')}`;
      }
      
      // Array of objects - special table-like format
      if (data.length === 0) {
        return '[]:';
      }

      const firstObj = data[0];
      if (typeof firstObj !== 'object' || firstObj === null) {
        // Fallback for mixed arrays
         return data.map(item => `\n${indent}- ${encodeToon(item, indentLevel + 1).trim()}`).join('');
      }

      const headers = Object.keys(firstObj);
      const headerString = `[${data.length}]{${headers.join(',')}}:`;
      
      const rows = data.map(item => {
        const rowValues = headers.map(header => {
            const value = item[header];
            if (Array.isArray(value)) {
                // If a value in a row is an array, join it. This is a simplification.
                return value.join('/');
            }
            return String(item[header]);
        });
        return `  ${rowValues.join(',')}`;
      });

      return `${headerString}\n${rows.join('\n')}`;

  } else if (typeof data === 'object' && data !== null) {
    const lines: string[] = [];
    for (const key in data) {
      if (!Object.prototype.hasOwnProperty.call(data, key)) continue;
      
      const value = data[key];
      if (Array.isArray(value)) {
        if (value.every(item => typeof item !== 'object' || item === null)) {
           // Array of primitives
           lines.push(`${indent}${key}[${value.length}]: ${encodeToon(value, indentLevel)}`);
        } else {
            // Array of objects
            lines.push(`${indent}${key}[${value.length}]:${encodeToon(value, indentLevel + 1)}`);
        }
      } else if (typeof value === 'object' && value !== null) {
        lines.push(`${indent}${key}:\n${encodeToon(value, indentLevel + 1)}`);
      } else {
        lines.push(`${indent}${key}: ${value}`);
      }
    }
    return lines.join('\n');
  } else {
    return String(data);
  }
}

function parseValue(val: string): any {
    val = val.trim();
    if (val === 'true') return true;
    if (val === 'false') return false;
    if (val === 'null') return null;
    if (val === 'undefined') return undefined;
    if (!isNaN(Number(val)) && val.trim() !== '' && !val.startsWith('0') || val === '0') return Number(val);
    if (val.startsWith('"') && val.endsWith('"')) return val.slice(1, -1);
    return val;
}

function decodeToon(toonString: string): any {
    const lines = toonString.trim().split(/\r?\n/);

    const getIndent = (line: string) => (line.match(/^\s*/) || [''])[0].length;
    
    function parseBlock(startLine: number, requiredIndent: number): { data: any, nextLine: number } {
        let i = startLine;
        let result: any = {};
        let isArrayOfObjects = false;

        if (i < lines.length && lines[i].trim().startsWith('-')) {
            isArrayOfObjects = true;
            result = [];
        }

        while (i < lines.length) {
            const line = lines[i];
            const indent = getIndent(line);
            
            if (indent < requiredIndent) {
                break; // End of current block
            }
             if (indent > requiredIndent) {
                // This line is a child of a previous line, so it should have been consumed by a recursive call.
                // If we are here, it means it's part of a misformatted block, so we skip it.
                i++;
                continue;
            }

            const trimmedLine = line.trim();

            if (isArrayOfObjects) {
                if (trimmedLine.startsWith('-')) {
                    const { data: obj, nextLine: nextI } = parseBlock(i + 1, requiredIndent + 2);
                    result.push(obj);
                    i = nextI;
                } else {
                    break; // No more items in array
                }
            } else {
                const kvMatch = trimmedLine.match(/^([\w-]+):\s*(.*)$/);
                const apMatch = trimmedLine.match(/^([\w-]+)\[(\d+)\]:\s*(.*)$/); // Array of primitives
                const aoMatch = trimmedLine.match(/^([\w-]+)\[(\d+)\]:$/); // Array of objects
                const tableMatch = trimmedLine.match(/^\[(\d+)\]\{(.*)\}:$/); // Table-like array

                if (tableMatch) {
                    const [, , headersStr] = tableMatch;
                    const headers = headersStr.split(',');
                    const tableResult: any[] = [];
                    i++; // Move to first data row
                    while(i < lines.length && getIndent(lines[i]) > requiredIndent) {
                        const rowValues = lines[i].trim().split(',');
                        const rowObj: any = {};
                        headers.forEach((header, index) => {
                            rowObj[header] = parseValue(rowValues[index] || '');
                        });
                        tableResult.push(rowObj);
                        i++;
                    }
                    return { data: tableResult, nextLine: i };

                } else if (apMatch) { // Key: val1,val2
                    const [, key, , valuesStr] = apMatch;
                    result[key] = valuesStr.split(',').map(v => parseValue(v.trim()));
                    i++;
                } else if (aoMatch) { // Key[]:
                    const [, key] = aoMatch;
                    const { data: arr, nextLine: nextI } = parseBlock(i + 1, requiredIndent + 2);
                    result[key] = arr;
                    i = nextI;
                } else if (kvMatch) { // Key: value or Key:
                    const [, key, value] = kvMatch;
                    if (value === '') { // Key: -> indicates a nested object
                        const { data: obj, nextLine: nextI } = parseBlock(i + 1, requiredIndent + 2);
                        result[key] = obj;
                        i = nextI;
                    } else {
                        result[key] = parseValue(value);
                        i++;
                    }
                } else {
                     i++; // malformed line
                }
            }
        }
        return { data: result, nextLine: i };
    }
    
    return parseBlock(0, 0).data;
}


// --- Generic Converters ---

function csvToJson(csv: string): { data: any[] | null; error?: string } {
  try {
    const lines = csv.trim().split(/\r?\n/);
    if (lines.length === 0) return { data: [] };
    if (lines.length === 1 && lines[0] === '') return { data: [] };
    
    const result: any[] = [];
    const headers = lines[0].split(',').map(h => h.trim());

    for (let i = 1; i < lines.length; i++) {
      if (!lines[i]) continue;
      const currentline = lines[i].match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g) || [];

      const obj: { [key: string]: any } = {};
      for (let j = 0; j < headers.length; j++) {
        let value = (currentline[j] || '').trim();
        if (value.startsWith('"') && value.endsWith('"')) {
          value = value.slice(1, -1).replace(/""/g, '"');
        }
        // Attempt to convert to number or boolean
        if (value.toLowerCase() === 'true') {
          obj[headers[j]] = true;
        } else if (value.toLowerCase() === 'false') {
          obj[headers[j]] = false;
        } else if (!isNaN(Number(value)) && value.trim() !== '') {
          obj[headers[j]] = Number(value);
        } else {
          obj[headers[j]] = value;
        }
      }
      result.push(obj);
    }
    return { data: result };
  } catch (e: any) {
    return { data: null, error: e.message };
  }
}

function jsonToCsv(json: any): { data: string | null; error?: string } {
  try {
    let data = json;
    if (!Array.isArray(json)) {
        if (typeof json === 'object' && json !== null) {
            const keys = Object.keys(json);
            if (keys.length === 1 && Array.isArray(json[keys[0]])) {
                 data = json[keys[0]];
            } else {
                 data = [json];
            }
        } else {
            return { data: null, error: 'CSV conversion requires a JSON array of objects.'};
        }
    }
    
    if (data.length === 0) {
      return { data: "" };
    }
    if(typeof data[0] !== 'object' || data[0] === null){
        return { data: null, error: 'CSV conversion requires a JSON array of objects.'};
    }
    const headers = Object.keys(data[0]);
    const csvRows = [headers.join(',')];

    for (const row of data) {
      const values = headers.map(header => {
        const value = row[header] === null || row[header] === undefined ? "" : row[header];
        const escaped = ('' + value).replace(/"/g, '""');
        return `"${escaped}"`;
      });
      csvRows.push(values.join(','));
    }
    return { data: csvRows.join('\n') };
  } catch (e: any) {
    return { data: null, error: e.message };
  }
}

export function convertData(
  input: string,
  from: DataFormat,
  to: DataFormat
): ConversionResult {
  if (!input.trim()) {
    return { converted: '' };
  }
  if (from === to) {
    return { converted: input };
  }

  let intermediateJson: any;

  // Step 1: Parse input to JSON
  try {
    switch (from) {
      case 'JSON':
        intermediateJson = JSON.parse(input);
        break;
      case 'CSV':
        const csvResult = csvToJson(input);
        if (csvResult.error) return { converted: '', error: `CSV Parsing: ${csvResult.error}` };
        intermediateJson = csvResult.data;
        break;
      case 'YAML':
        intermediateJson = yaml.load(input);
        break;
      case 'TOON':
        intermediateJson = decodeToon(input);
        break;
      case 'Text':
        intermediateJson = { text: input };
        break;
      default:
        return { converted: '', error: `Unsupported input format: ${from}` };
    }
  } catch (e: any) {
    return { converted: '', error: `Invalid ${from} format: ${e.message}` };
  }

  // Step 2: Stringify JSON to output format
  try {
    switch (to) {
      case 'JSON':
        return { converted: JSON.stringify(intermediateJson, null, 2) };
      case 'CSV':
        const csvResult = jsonToCsv(intermediateJson);
        if (csvResult.error) return { converted: '', error: `CSV Stringifying: ${csvResult.error}` };
        return { converted: csvResult.data! };
      case 'YAML':
        return { converted: yaml.dump(intermediateJson, { indent: 2 }) };
      case 'TOON':
        return { converted: encodeToon(intermediateJson) };
      case 'Text':
         if (typeof intermediateJson === 'string') return { converted: intermediateJson };
         if (intermediateJson && typeof intermediateJson === 'object' && 'text' in intermediateJson && Object.keys(intermediateJson).length === 1) return { converted: intermediateJson.text };
         return { converted: JSON.stringify(intermediateJson, null, 2) };
      default:
        return { converted: '', error: `Unsupported output format: ${to}` };
    }
  } catch (e: any) {
     return { converted: '', error: `Failed to convert to ${to}: ${e.message}` };
  }
}
