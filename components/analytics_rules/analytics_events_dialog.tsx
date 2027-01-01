"use client";

import { getAnalyticsEvents } from "@/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollText } from "lucide-react";
import { useParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { toast } from "sonner";
import { AnalyticsEventsRetrieveSchema } from "typesense/lib/Typesense/AnalyticsEvents";

const DEFAULT_LIMIT = 100;
/** The most Typesense returns. */
const MAX_LIMIT = 1000;

/** Typesense only serves logged events one user at a time. */
const AnalyticsEventsDialog = ({ ruleName }: { ruleName: string }) => {
  const params = useParams<{ id: string }>();
  const [userId, setUserId] = useState("");
  const [limit, setLimit] = useState(String(DEFAULT_LIMIT));
  const [isLoading, setIsLoading] = useState(false);
  const [events, setEvents] =
    useState<AnalyticsEventsRetrieveSchema["events"]>();

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsLoading(true);
    const result = await getAnalyticsEvents(
      params.id,
      ruleName,
      userId.trim(),
      Number(limit),
    );
    setIsLoading(false);
    if (!result.success) {
      toast.error("Error", {
        description: result.error,
        className: "font-mono",
      });
      return;
    }
    setEvents(result.value);
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon" title="Events">
          <ScrollText className="h-5 w-5 text-muted-foreground" />
          <span className="sr-only">View events</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="lg:max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-mono">{ruleName} events</DialogTitle>
          <DialogDescription className="font-mono">
            The most recent logged events of one user. New events show up after
            the next analytics flush.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex items-end gap-3">
          <div className="grid gap-2 flex-1">
            <Label htmlFor="event-user-id" className="font-mono">
              User Id
            </Label>
            <Input
              id="event-user-id"
              className="font-mono"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
            />
          </div>
          <div className="grid gap-2 w-32">
            <Label htmlFor="event-limit" className="font-mono">
              Max Events
            </Label>
            <Input
              id="event-limit"
              type="number"
              min={1}
              max={MAX_LIMIT}
              step={1}
              required
              className="font-mono"
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
            />
          </div>
          <Button
            type="submit"
            className="font-mono"
            disabled={isLoading || !userId.trim()}
          >
            Load
          </Button>
        </form>
        {events?.length === 0 && (
          <p className="font-mono text-center text-muted-foreground">
            No saved events for this user
          </p>
        )}
        {!!events?.length && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="font-mono">Time</TableHead>
                <TableHead className="font-mono">Type</TableHead>
                <TableHead className="font-mono">Documents</TableHead>
                <TableHead className="font-mono">Query</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.map((item, index) => (
                <TableRow key={index} className="font-mono">
                  <TableCell>
                    {/* Microseconds since the epoch */}
                    {new Date(item.timestamp / 1000).toLocaleString("en-US")}
                  </TableCell>
                  <TableCell>{item.event_type}</TableCell>
                  <TableCell>
                    {item.doc_ids?.join(", ") || item.doc_id || "N/A"}
                  </TableCell>
                  <TableCell>{item.query || "N/A"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default AnalyticsEventsDialog;
