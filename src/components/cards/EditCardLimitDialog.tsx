import { useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { cardNetworks } from "@/lib/cardNetworks";

export interface CardEditUpdates {
  name: string;
  credit_limit: number;
  color: string | null;
  network: string | null;
  alias: string | null;
}

interface EditCardLimitDialogProps {
  cardId: string;
  cardName: string;
  currentLimit: number;
  color?: string | null;
  network?: string | null;
  alias?: string | null;
  onUpdate: (id: string, updates: Partial<CardEditUpdates>) => Promise<{ success: boolean }>;
}

/** Edits name, limit, colour, network and import nickname of an existing card. */
export function EditCardLimitDialog({ cardId, cardName, currentLimit, color, network, alias, onUpdate }: EditCardLimitDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(cardName);
  const [limit, setLimit] = useState(String(currentLimit));
  const [net, setNet] = useState(network ?? "");
  const [nick, setNick] = useState(alias ?? "");
  const [hex, setHex] = useState(color ?? "#8a05be");
  const [useColor, setUseColor] = useState(!!color);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const reset = (o: boolean) => {
    if (o) { setName(cardName); setLimit(String(currentLimit)); setNet(network ?? ""); setNick(alias ?? ""); setHex(color ?? "#8a05be"); setUseColor(!!color); }
    setOpen(o);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newLimit = parseFloat(limit.replace(",", "."));
    if (!name.trim()) return toast({ title: "Erro", description: "Informe o nome do cartão", variant: "destructive" });
    if (isNaN(newLimit) || newLimit <= 0) return toast({ title: "Erro", description: "Digite um limite válido", variant: "destructive" });
    if (nick.trim().length > 20) return toast({ title: "Erro", description: "O apelido deve ter até 20 caracteres", variant: "destructive" });
    setLoading(true);
    const result = await onUpdate(cardId, {
      name: name.trim(), credit_limit: newLimit, network: net || null, alias: nick.trim() || null, color: useColor ? hex : null,
    });
    setLoading(false);
    if (result.success) { toast({ title: "Cartão atualizado" }); setOpen(false); }
  };

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Editar cartão" className="absolute top-2 right-2 z-20 text-white/80 hover:text-white hover:bg-white/20">
          <Pencil className="w-4 h-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="mobile-dialog sm:max-w-[400px] overflow-y-auto">
        <DialogHeader><DialogTitle>Editar cartão</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-2">
            <Label htmlFor="edit-name">Nome no cartão</Label>
            <Input id="edit-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Bandeira</Label>
            <Select value={net} onValueChange={setNet}>
              <SelectTrigger><SelectValue placeholder="Visa, Mastercard, Elo..." /></SelectTrigger>
              <SelectContent>{cardNetworks.map((n) => <SelectItem key={n.value} value={n.value}>{n.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="edit-alias">Apelido para importar</Label>
              <Input id="edit-alias" value={nick} maxLength={20} onChange={(e) => setNick(e.target.value)} placeholder="Ex: NU, Belo" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-color">Cor</Label>
              <div className="flex items-center gap-2">
                <Input id="edit-color" type="color" value={hex} onChange={(e) => { setHex(e.target.value); setUseColor(true); }} className="h-11 w-16 p-1 cursor-pointer" />
                {useColor ? <Button type="button" variant="ghost" size="sm" onClick={() => setUseColor(false)}>Padrão</Button>
                  : <span className="text-xs text-muted-foreground">Padrão do banco</span>}
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-limit">Limite</Label>
            <Input id="edit-limit" inputMode="decimal" value={limit} onChange={(e) => setLimit(e.target.value)} />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>{loading ? "Salvando..." : "Salvar"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
