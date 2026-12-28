import React, { useId } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ActivityIcon, CheckIcon, XIcon } from "lucide-react";

interface PasswordStrengthAnalyzerProps {
  password: string;
  generatedBits?: number;
  bitLimit?: number;
}

import { analyzePasswordStrength } from "@/utils/strength";

const PasswordStrengthAnalyzer: React.FC<PasswordStrengthAnalyzerProps> = ({ password, generatedBits, bitLimit }) => {
  const checklistHeadingId = useId();
  const analysis = analyzePasswordStrength(password, generatedBits, bitLimit);

  const getPasswordStrengthColor = () => {
    switch (analysis.strength) {
      case "weak": return "bg-foreground/35";
      case "moderate": return "bg-foreground/50";
      case "strong": return "bg-foreground/75";
      case "very-strong": return "bg-foreground";
      default: return "bg-zinc-300";
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="border-border/60">
          <ActivityIcon className="h-4 w-4" />
          <span>Analyze</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="border-b pb-4">
          <DialogTitle className="flex items-center gap-2 text-xl font-semibold">
            <ActivityIcon className="h-5 w-5" />
            Strength analysis
          </DialogTitle>
          <DialogDescription className="text-muted-foreground/85 text-xs">
            {generatedBits ? "Each randomly selected word adds 11 bits. Formatting adds no extra randomness." : "Estimates based on length, character types and patterns."}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          {password ? (
            <>
              <div className="space-y-4 rounded-xl border bg-secondary p-4">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">Overall rating</p>
                    <p className="mt-1 text-2xl font-semibold capitalize text-foreground">
                      {analysis.strength.replace("-", " ")}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono text-sm text-foreground font-medium">~{analysis.entropyBits} bits</span>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Entropy</p>
                  </div>
                </div>
                <div 
                  className="h-3 w-full overflow-hidden rounded-full border bg-background" 
                  role="progressbar" 
                  aria-label="Password strength" 
                  aria-valuenow={analysis.score} 
                  aria-valuemin={0} 
                  aria-valuemax={100}
                >
                  <div 
                    className={`h-full rounded-full transition-all duration-300 ${getPasswordStrengthColor()}`}
                    style={{ width: `${analysis.score}%` }}
                  ></div>
                </div>
                <p className="flex justify-between gap-4 text-sm">
                  <span className="text-muted-foreground">Est. offline crack time</span>
                  <span className="font-medium text-foreground">{analysis.timeToCrack}</span>
                </p>
              </div>
              
              <div className="space-y-4">
                <h4 id={checklistHeadingId} className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">Security checklist</h4>
                <div className="grid gap-2 [&>div]:min-h-11 [&>div]:rounded-lg [&>div]:border [&>div]:p-3 [&_svg]:shrink-0" role="list" aria-labelledby={checklistHeadingId}>
                  <div className="flex items-center" role="listitem">
                    {analysis.hasMinLength ? (
                      <CheckIcon className="h-4 w-4 text-foreground mr-2.5" />
                    ) : (
                      <XIcon className="h-4 w-4 text-foreground/35 mr-2.5" />
                    )}
                    <span className="text-xs font-medium text-foreground/90">At least 12 characters</span>
                  </div>
                  <div className="flex items-center" role="listitem">
                    {analysis.hasLowercase ? (
                      <CheckIcon className="h-4 w-4 text-foreground mr-2.5" />
                    ) : (
                      <XIcon className="h-4 w-4 text-foreground/35 mr-2.5" />
                    )}
                    <span className="text-xs font-medium text-foreground/90">Contains lowercase letters</span>
                  </div>
                  <div className="flex items-center" role="listitem">
                    {analysis.hasUppercase ? (
                      <CheckIcon className="h-4 w-4 text-foreground mr-2.5" />
                    ) : (
                      <XIcon className="h-4 w-4 text-foreground/35 mr-2.5" />
                    )}
                    <span className="text-xs font-medium text-foreground/90">Contains uppercase letters</span>
                  </div>
                  <div className="flex items-center" role="listitem">
                    {analysis.hasNumber ? (
                      <CheckIcon className="h-4 w-4 text-foreground mr-2.5" />
                    ) : (
                      <XIcon className="h-4 w-4 text-foreground/35 mr-2.5" />
                    )}
                    <span className="text-xs font-medium text-foreground/90">Contains numbers</span>
                  </div>
                  <div className="flex items-center" role="listitem">
                    {analysis.hasSymbol ? (
                      <CheckIcon className="h-4 w-4 text-foreground mr-2.5" />
                    ) : (
                      <XIcon className="h-4 w-4 text-foreground/35 mr-2.5" />
                    )}
                    <span className="text-xs font-medium text-foreground/90">Contains symbols</span>
                  </div>
                  <div className="flex items-center" role="listitem">
                    {analysis.hasNoRepeatingChars && analysis.hasNoRepeatingCycles ? (
                      <CheckIcon className="h-4 w-4 text-foreground mr-2.5" />
                    ) : (
                      <XIcon className="h-4 w-4 text-foreground/35 mr-2.5" />
                    )}
                    <span className="text-xs font-medium text-foreground/90">No repeated characters or cyclical patterns</span>
                  </div>
                  <div className="flex items-center" role="listitem">
                    {analysis.hasNoSequentialOrWalk ? (
                      <CheckIcon className="h-4 w-4 text-foreground mr-2.5" />
                    ) : (
                      <XIcon className="h-4 w-4 text-foreground/35 mr-2.5" />
                    )}
                    <span className="text-xs font-medium text-foreground/90">No keyboard walks or alphabetical sequences</span>
                  </div>
                  <div className="flex items-center" role="listitem">
                    {analysis.hasNoCommonPatterns ? (
                      <CheckIcon className="h-4 w-4 text-foreground mr-2.5" />
                    ) : (
                      <XIcon className="h-4 w-4 text-foreground/35 mr-2.5" />
                    )}
                    <span className="text-xs font-medium text-foreground/90">No common dictionary words or predictable phrases</span>
                  </div>
                </div>
              </div>
              
              <div className="text-xs text-muted-foreground leading-relaxed rounded-lg border p-4">
                <p>
                  Estimated crack time is a theoretical offline attack estimate assuming dedicated GPU hardware testing 10 billion guesses/second against fast hashes. Predictable phrases, repeated patterns, or reused passwords can be cracked much faster. This check runs entirely locally in your browser and does not check compromised breach databases.
                </p>
              </div>
            </>
          ) : (
            <div className="text-center py-10 text-sm text-muted-foreground">
              Generate a password first to see its strength and checklist here.
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PasswordStrengthAnalyzer;