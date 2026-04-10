"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getGiftCards,
  createGiftCard,
  getGiftCardTransactions,
  addCredit,
} from "@/app/actions/gift-cards";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Eye, DollarSign } from "lucide-react";

type GiftCard = Awaited<ReturnType<typeof getGiftCards>>[number];
type Transaction = Awaited<ReturnType<typeof getGiftCardTransactions>>[number];

export default function GiftCardsPage() {
  const [cards, setCards] = useState<GiftCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [transactionsOpen, setTransactionsOpen] = useState(false);
  const [creditOpen, setCreditOpen] = useState(false);
  const [selectedCard, setSelectedCard] = useState<GiftCard | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const fetchCards = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getGiftCards();
      setCards(data);
    } catch {
      setCards([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCards();
  }, [fetchCards]);

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    await createGiftCard({
      initialBalance: Math.round(parseFloat(form.get("balance") as string) * 100),
      purchaserName: (form.get("purchaserName") as string) || undefined,
      purchaserEmail: (form.get("purchaserEmail") as string) || undefined,
      recipientName: (form.get("recipientName") as string) || undefined,
      recipientEmail: (form.get("recipientEmail") as string) || undefined,
    });
    setCreateOpen(false);
    fetchCards();
  }

  async function viewTransactions(card: GiftCard) {
    setSelectedCard(card);
    const txns = await getGiftCardTransactions(card.id);
    setTransactions(txns);
    setTransactionsOpen(true);
  }

  async function handleAddCredit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedCard) return;
    const form = new FormData(e.currentTarget);
    await addCredit(
      selectedCard.id,
      Math.round(parseFloat(form.get("amount") as string) * 100),
      form.get("note") as string
    );
    setCreditOpen(false);
    fetchCards();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div />
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Gift Card
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Gift Card</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="balance">Initial Balance ($)</Label>
                <Input id="balance" name="balance" type="number" step="0.01" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="purchaserName">Purchaser Name</Label>
                  <Input id="purchaserName" name="purchaserName" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="purchaserEmail">Purchaser Email</Label>
                  <Input id="purchaserEmail" name="purchaserEmail" type="email" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="recipientName">Recipient Name</Label>
                  <Input id="recipientName" name="recipientName" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="recipientEmail">Recipient Email</Label>
                  <Input id="recipientEmail" name="recipientEmail" type="email" />
                </div>
              </div>
              <Button type="submit" className="w-full">Create Gift Card</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Gift Cards</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-muted-foreground text-center py-8">Loading...</p>
          ) : cards.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No gift cards yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Balance</TableHead>
                  <TableHead>Recipient</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Transactions</TableHead>
                  <TableHead className="w-[100px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {cards.map((card) => (
                  <TableRow key={card.id}>
                    <TableCell className="font-mono text-sm">{card.code}</TableCell>
                    <TableCell>
                      <span className="font-medium">
                        ${(card.currentBalance / 100).toFixed(2)}
                      </span>
                      <span className="text-muted-foreground text-xs ml-1">
                        / ${(card.initialBalance / 100).toFixed(2)}
                      </span>
                    </TableCell>
                    <TableCell>{card.recipientName ?? card.recipientEmail ?? "--"}</TableCell>
                    <TableCell>
                      <Badge variant={card.isActive ? "default" : "secondary"}>
                        {card.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>{card.transactionCount}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => viewTransactions(card)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setSelectedCard(card);
                            setCreditOpen(true);
                          }}
                        >
                          <DollarSign className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Transactions Dialog */}
      <Dialog open={transactionsOpen} onOpenChange={setTransactionsOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Transactions - {selectedCard?.code}</DialogTitle>
          </DialogHeader>
          {transactions.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">No transactions.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Note</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((txn) => (
                  <TableRow key={txn.id}>
                    <TableCell>
                      <Badge variant={txn.type === "credit" ? "default" : "secondary"}>
                        {txn.type}
                      </Badge>
                    </TableCell>
                    <TableCell className={txn.type === "redemption" ? "text-red-600" : "text-green-600"}>
                      {txn.type === "redemption" ? "-" : "+"}${(Math.abs(txn.amount) / 100).toFixed(2)}
                    </TableCell>
                    <TableCell>{txn.note ?? "--"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Credit Dialog */}
      <Dialog open={creditOpen} onOpenChange={setCreditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Credit - {selectedCard?.code}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddCredit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="creditAmount">Amount ($)</Label>
              <Input id="creditAmount" name="amount" type="number" step="0.01" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="creditNote">Note</Label>
              <Input id="creditNote" name="note" required />
            </div>
            <Button type="submit" className="w-full">Add Credit</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
