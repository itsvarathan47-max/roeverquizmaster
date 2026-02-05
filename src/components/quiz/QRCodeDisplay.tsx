import { QRCodeSVG } from 'qrcode.react';
import { Copy, Check, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface QRCodeDisplayProps {
  quizId: string;
  title?: string;
}

const QRCodeDisplay = ({ quizId, title }: QRCodeDisplayProps) => {
  const [copied, setCopied] = useState(false);
  
  // Get the current origin for the join link
  const joinUrl = `${window.location.origin}/join/${quizId}`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(joinUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card className="border-2">
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-lg">
          {title || 'Scan to Join'}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4">
        <div className="p-4 bg-background rounded-xl border-2 border-border">
          <QRCodeSVG
            value={joinUrl}
            size={180}
            level="H"
            includeMargin={false}
            bgColor="transparent"
            fgColor="hsl(var(--foreground))"
          />
        </div>

        <div className="w-full">
          <p className="text-xs text-muted-foreground text-center mb-2">
            Or share this link:
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-xs bg-muted px-3 py-2 rounded-lg truncate">
              {joinUrl}
            </code>
            <Button
              size="sm"
              variant="outline"
              onClick={handleCopy}
              className="shrink-0"
            >
              {copied ? (
                <Check className="h-4 w-4 text-success" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          className="text-xs"
          onClick={() => window.open(joinUrl, '_blank')}
        >
          <ExternalLink className="h-3 w-3 mr-1" />
          Open in new tab
        </Button>
      </CardContent>
    </Card>
  );
};

export default QRCodeDisplay;
