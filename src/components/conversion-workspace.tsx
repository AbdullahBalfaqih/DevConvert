
"use client";

import { useState, useTransition, useEffect, useRef } from 'react';
import {
  Clipboard,
  ClipboardCheck,
  Download,
  Loader2,
  Sparkles,
  Upload,
  Trash2,
  CheckCircle,
  ArrowRight,
  FileUp,
} from 'lucide-react';
import {
  Card,
  CardContent,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { convertData } from '@/lib/converters';
import type { DataFormat } from '@/lib/converters';
import { ConversionStats } from './conversion-stats';
import { cn } from '@/lib/utils';

const formats: DataFormat[] = ['JSON', 'CSV', 'YAML', 'Text', 'TOON'];

export function ConversionWorkspace() {
  const [inputValue, setInputValue] = useState('');
  const [outputValue, setOutputValue] = useState('');
  const [inputFormat, setInputFormat] = useState<DataFormat>('JSON');
  const [outputFormat, setOutputFormat] = useState<DataFormat>('TOON');
  const [isFormatting, startFormattingTransition] = useTransition();
  const [isCopied, setIsCopied] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const { toast, dismiss } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [inputTokens, setInputTokens] = useState(0);
  const [outputTokens, setOutputTokens] = useState(0);

  const countTokens = (str: string) => {
    if (!str) return 0;
    // A common approximation for tokens is 1 token ~ 4 characters
    return Math.ceil(str.length / 4);
  };

  useEffect(() => {
    if (isCopied) {
      const timer = setTimeout(() => setIsCopied(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [isCopied]);
  
  useEffect(() => {
    const { converted, error } = convertData(inputValue, inputFormat, outputFormat);
    if (error) {
       setOutputValue(`Error: ${error}`);
    } else {
       setOutputValue(converted);
    }
    setInputTokens(countTokens(inputValue));
    setOutputTokens(countTokens(converted));
  }, [inputValue, inputFormat, outputFormat]);


  const handleFormat = () => {
    if (!inputValue.trim()) {
      toast({
        title: 'Input is empty',
        description: 'Please enter some code to format.',
        variant: 'destructive',
      });
      return;
    }
    const { id } = toast({
        title: 'Formatting in progress...',
        description: 'Please wait while we beautify your code.',
    });
    startFormattingTransition(() => {
      const { converted, error } = convertData(inputValue, inputFormat, inputFormat);
      dismiss(id);
      if (error) {
        toast({
          title: 'Formatting Error',
          description: `Could not format the code. Error: ${error}`,
          variant: 'destructive',
        });
      } else {
        setInputValue(converted);
        toast({
          title: 'Code Formatted',
          description: 'The code has been successfully beautified.',
        });
      }
    });
  };

  const handleValidate = () => {
    if (inputFormat !== 'JSON') return;
    if (!inputValue.trim()) {
      toast({
        title: 'Input is empty',
        description: 'Please enter some JSON to validate.',
        variant: 'destructive',
      });
      return;
    }
    const { id } = toast({ title: 'Validating JSON...'});
    try {
      JSON.parse(inputValue);
      dismiss(id);
      toast({
        title: 'Valid JSON',
        description: 'The JSON syntax is correct.',
      });
    } catch (e: any) {
      dismiss(id);
      toast({
        title: 'Invalid JSON',
        description: e.message,
        variant: 'destructive',
      });
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(outputValue);
    setIsCopied(true);
    toast({ title: 'Copied to clipboard!' });
  };

  const handleClear = () => {
    setInputValue('');
    setOutputValue('');
    toast({ title: 'Cleared workspace.'});
  };

  const handleDownload = () => {
    const blob = new Blob([outputValue], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `converted.${outputFormat.toLowerCase()}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({ title: 'Download started!'});
  };
  
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const processFile = (file: File) => {
    if (file) {
      const { id } = toast({ title: 'Uploading file...'});
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        setInputValue(content);
        dismiss(id);
        toast({ title: 'File uploaded successfully!'});
        // Reset file input to allow uploading the same file again
        if(fileInputRef.current) {
            fileInputRef.current.value = "";
        }
      };
      reader.onerror = () => {
          dismiss(id);
          toast({ title: 'Error reading file.', variant: 'destructive'});
      }
      reader.readAsText(file);
    }
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    processFile(file!);
  };

  const handleDragEvents = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    handleDragEvents(e);
    setIsDragging(true);
  };
  
  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    handleDragEvents(e);
     // Check if the leave target is outside the main dropzone
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
       setIsDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    handleDragEvents(e);
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    } else {
      toast({ title: 'No file dropped.', variant: 'destructive'});
    }
  };
  
  const tokenReduction = inputTokens > 0 ? ((inputTokens - outputTokens) / inputTokens) * 100 : 0;


  return (
    <Card className="shadow-2xl border-2 border-foreground transform-gpu transition-all duration-300 ease-out hover:shadow-primary/20">
      <CardContent className="p-4 md:p-6">
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1fr_auto_1fr]">
          {/* Input Area */}
          <div 
            className="flex h-full flex-col gap-2 relative"
            onDrop={handleDrop}
            onDragOver={handleDragEvents}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
          >
            <div className="flex items-center justify-between">
              <Select value={inputFormat} onValueChange={(v) => setInputFormat(v as DataFormat)}>
                <SelectTrigger className="font-semibold w-[120px]">
                  <SelectValue placeholder="Select input format" />
                </SelectTrigger>
                <SelectContent>
                  {formats.map((f) => (
                    <SelectItem key={`in-${f}`} value={f}>{f}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="text-sm font-medium text-muted-foreground">
                {inputFormat}: {inputTokens} tokens
              </div>
            </div>
            <Textarea
              placeholder={`Paste your ${inputFormat} here...`}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className={cn(
                "font-code flex-1 resize-y text-sm min-h-[300px] md:min-h-[400px] border-2 border-input focus:border-primary transition-all",
                isDragging && "border-primary border-dashed"
              )}
            />
            {isDragging && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-4 bg-background/80 backdrop-blur-sm rounded-lg">
                    <FileUp className="h-16 w-16 text-primary" />
                    <p className="text-lg font-semibold text-primary">Drop file to upload</p>
                </div>
            )}
          </div>

          {/* Divider */}
          <div className="flex items-center justify-center h-full lg:pt-8">
             <div className="text-center">
                <ArrowRight className="h-8 w-8 text-muted-foreground hidden lg:block" />
                {inputTokens > 0 && outputTokens > 0 && (
                    <div className="mt-2 text-sm font-bold text-blue-500">
                        &#x2193; {tokenReduction.toFixed(0)}%
                    </div>
                )}
             </div>
          </div>

          {/* Output Area */}
          <div className="flex h-full flex-col gap-2">
            <div className="flex items-center justify-between">
              <Select value={outputFormat} onValueChange={(v) => setOutputFormat(v as DataFormat)}>
                <SelectTrigger className="font-semibold w-[120px]">
                  <SelectValue placeholder="Select output format" />
                </SelectTrigger>
                <SelectContent>
                  {formats.map((f) => (
                    <SelectItem key={`out-${f}`} value={f}>{f}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="text-sm font-medium text-muted-foreground">
                {outputFormat}: {outputTokens} tokens
              </div>
            </div>
            <Textarea
              placeholder="Result will appear here..."
              value={outputValue}
              readOnly
              className="font-code flex-1 resize-y bg-secondary text-sm min-h-[300px] md:min-h-[400px] border-2 border-dashed"
            />
          </div>
        </div>

        <ConversionStats inputTokens={inputTokens} outputTokens={outputTokens} />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={handleFormat} disabled={isFormatting} size="lg" className="font-bold">
              {isFormatting ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Sparkles />
              )}
              {isFormatting ? 'Formatting...' : 'Auto-format & Beautify'}
            </Button>
            {inputFormat === 'JSON' && (
              <Button onClick={handleValidate} variant="outline" size="lg">
                <CheckCircle />
                Validate JSON
              </Button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept=".json,.csv,.yaml,.txt,.toon"
            />
            <Button onClick={handleUploadClick} variant="ghost" size="icon" title="Upload File">
              <Upload className="h-6 w-6"/>
            </Button>
            <Button onClick={handleDownload} variant="ghost" size="icon" title="Download Result" disabled={!outputValue}>
              <Download className="h-6 w-6"/>
            </Button>
            <Button onClick={handleCopy} variant="ghost" size="icon" title="Copy to Clipboard" disabled={!outputValue}>
              {isCopied ? <ClipboardCheck className="h-6 w-6"/> : <Clipboard className="h-6 w-6"/>}
            </Button>
            <Button onClick={handleClear} variant="ghost" size="icon" title="Clear All">
              <Trash2 className="h-6 w-6"/>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
