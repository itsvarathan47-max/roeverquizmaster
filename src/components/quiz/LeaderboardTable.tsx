import { Trophy, Medal, Award, Search, Download } from 'lucide-react';
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { LeaderboardEntry } from '@/types/quiz';
import { cn } from '@/lib/utils';

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
  showSearch?: boolean;
  onExport?: () => void;
}

const LeaderboardTable = ({ entries, showSearch = true, onExport }: LeaderboardTableProps) => {
  const [search, setSearch] = useState('');

  const filteredEntries = entries.filter(entry =>
    entry.participant.name.toLowerCase().includes(search.toLowerCase()) ||
    entry.participant.registerNumber.toLowerCase().includes(search.toLowerCase())
  );

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="h-5 w-5 text-warning" />;
      case 2:
        return <Medal className="h-5 w-5 text-muted-foreground" />;
      case 3:
        return <Award className="h-5 w-5 text-warning/70" />;
      default:
        return <span className="text-muted-foreground font-medium">{rank}</span>;
    }
  };

  const formatTime = (ms: number) => {
    const seconds = ms / 1000;
    return `${seconds.toFixed(1)}s`;
  };

  return (
    <div className="space-y-4">
      {(showSearch || onExport) && (
        <div className="flex items-center gap-4 flex-wrap">
          {showSearch && (
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or register number..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          )}
          {onExport && (
            <Button variant="outline" onClick={onExport}>
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          )}
        </div>
      )}

      <div className="rounded-lg border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-16 text-center">Rank</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Register No.</TableHead>
              <TableHead className="text-center">Score</TableHead>
              <TableHead className="text-center">Correct</TableHead>
              <TableHead className="text-center">Avg. Time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredEntries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No participants found
                </TableCell>
              </TableRow>
            ) : (
              filteredEntries.map((entry) => (
                <TableRow
                  key={entry.participant.id}
                  className={cn(
                    entry.rank <= 3 && 'bg-primary/5',
                    entry.rank === 1 && 'bg-warning/10'
                  )}
                >
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center">
                      {getRankIcon(entry.rank)}
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">{entry.participant.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {entry.participant.registerNumber}
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="font-bold text-primary">{entry.participant.score}</span>
                  </TableCell>
                  <TableCell className="text-center">
                    {entry.correctAnswers}/{entry.totalQuestions}
                  </TableCell>
                  <TableCell className="text-center text-muted-foreground">
                    {formatTime(entry.averageTime)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default LeaderboardTable;
