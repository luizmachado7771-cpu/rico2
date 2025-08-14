'use client';

import { useState, useEffect } from "react";
import useAuth from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2 } from "lucide-react";

export default function CriarCampanha() {
  const router = useRouter();
  const { loading, authenticated } = useAuth();

  const bancosINSS = [
    "001 - Banco do Brasil S.A.",
    "003 - Banco da Amazônia S.A.",
    "004 - Banco do Nordeste do Brasil S.A.",
    "007 - Banco Nacional de Desenvolvimento Econômico e Social (BNDES)",
    "010 - Credicoamo Crédito, Financiamento e Investimento S.A.",
    "012 - Banco Inbursa S.A.",
    "014 - Natixis Brasil S.A.",
    "015 - Banco Comercial e de Investimento Sudameris S.A.",
    "016 - Banco Poupex S.A.",
    "017 - Banco Sofisa S.A.",
    "018 - Banco Tricury S.A.",
    "021 - BANESTES S.A. - Banco do Estado do Espírito Santo",
    "025 - Banco Alfa S.A.",
    "029 - Banco Banerj S.A.",
    "031 - Banco Beg S.A.",
    "033 - Banco Santander (Brasil) S.A.",
    "036 - Banco Bradesco BBI S.A.",
    "037 - Banco do Estado do Pará S.A. (Banpará)",
    "041 - Banco do Estado de Sergipe S.A.",
    "047 - Banco do Estado do Rio Grande do Sul S.A. (Banrisul)",
    "062 - Hipercard Banco Múltiplo S.A.",
    "073 - Banco Popular do Brasil S.A.",
    "077 - Banco Inter S.A.",
    "104 - Caixa Econômica Federal",
    "107 - Banco BBM S.A.",
    "121 - Banco Agiplan S.A. (Agibank)",
    "124 - Banco Palmares S.A.",
    "125 - Banco Bradesco Cartões S.A.",
    "184 - Banco Itaú BBA S.A.",
    "204 - Banco Bradesco Financiamentos S.A.",
    "208 - Banco UBS Pactual S.A.",
    "212 - Banco Original S.A.",
    "213 - Banco Arbi S.A.",
    "214 - Banco Dibens S.A.",
    "215 - Banco Comercial Pérsio S.A.",
    "217 - Banco John Deere S.A.",
    "218 - Banco Bonsucesso S.A.",
    "222 - Banco Calyon Brasil S.A.",
    "224 - Banco Fibra S.A.",
    "225 - Banco Brascan S.A.",
    "229 - Banco Cruzeiro do Sul S.A.",
    "230 - Unicard Banco Múltiplo S.A.",
    "233 - Banco GE Capital S.A.",
    "237 - Banco Bradesco S.A.",
    "246 - Banco ABC Brasil S.A.",
    "248 - Banco Boavista Interatlântico S.A.",
    "249 - Banco Investcred Unibanco S.A.",
    "250 - Banco Schahin S.A.",
    "265 - Banco Fator S.A.",
    "318 - Banco BMG S.A.",
    "320 - Banco Industrial e Comercial S.A.",
    "341 - Banco Itaú S.A.",
    "356 - Banco Real S.A.",
    "366 - Banco Société Générale Brasil S.A.",
    "370 - Banco WestLB do Brasil S.A.",
    "376 - Banco J. P. Morgan S.A.",
    "389 - Banco Mercantil do Brasil S.A.",
    "394 - Banco Fininvest S.A.",
    "399 - HSBC Bank Brasil S.A.",
    "409 - Unibanco - União de Bancos Brasileiros S.A.",
    "412 - Banco Capital S.A.",
    "422 - Banco Safra S.A.",
    "453 - Banco Rural S.A.",
    "456 - Banco Tokyo Mitsubishi UFJ Brasil S.A.",
    "464 - Banco Sumitomo Mitsui Brasileiro S.A.",
    "473 - Banco Caixa Geral - Brasil S.A.",
    "477 - Citibank N.A.",
    "487 - Deutsche Bank S.A. - Banco Alemão",
    "488 - JPMorgan Chase Bank",
    "492 - ING Bank N.V.",
    "494 - Banco de La Provincia de Buenos Aires",
    "495 - Banco La República Oriental del Uruguay",
    "505 - Banco Credit Suisse (Brasil) S.A.",
    "600 - Banco Luso Brasileiro S.A.",
    "604 - Banco Industrial do Brasil S.A.",
    "610 - Banco VR S.A.",
    "611 - Banco Paulista S.A.",
    "612 - Banco Guanabara S.A.",
    "613 - Banco Pecúnia S.A.",
    "623 - Banco Panamericano S.A.",
    "626 - Banco Ficsa S.A.",
    "630 - Banco Intercap S.A.",
    "633 - Banco Rendimento S.A.",
    "634 - Banco Triângulo S.A.",
    "637 - Banco Sofisa S.A.",
    "638 - Banco Prosper S.A.",
    "643 - Banco Pine S.A.",
    "652 - Itaú Unibanco Holding S.A.",
    "653 - Banco Indusval S.A.",
    "654 - Banco Digio S.A.",
    "655 - Banco Votorantim S.A.",
    "707 - Banco Daycoval S.A.",
    "719 - Banif-Banco Internacional do Funchal (Brasil) S.A.",
    "721 - Banco Credibel S.A.",
    "734 - Banco Gerdau S.A.",
    "735 - Banco Pottencial S.A.",
    "738 - Banco Morada S.A.",
    "739 - Banco Simples S.A.",
    "740 - Banco Barclays S.A.",
    "741 - Banco Ribeirão Preto S.A.",
    "743 - Banco Semear S.A.",
    "745 - Banco Citibank S.A.",
    "746 - Banco Modal S.A.",
    "747 - Banco Rabobank International Brasil S.A.",
    "748 - Banco Cooperativo Sicredi S.A.",
    "751 - Banco Cooperativo do Brasil S.A. (Bancoob)",
    "752 - Banco BNP Paribas Brasil S.A.",
    "753 - Banco Nuvem S.A.",
    "754 - Banco Sistema S.A.",
    "755 - Banco Brascan S.A.",
    "756 - Banco Cooperativo de Economia e Crédito Mútuo dos Municípios Mineiros Ltda. (SicoobMetropolitano)",
    "757 - Banco Cooperativo do Brasil S.A. (Bancoob)",
    "760 - Banco Industrial e Comercial S.A.",
    "762 - Banco CNH Capital S.A.",
    "765 - Banco Cruzeiro do Sul S.A.",
    "767 - Banco JP Morgan S.A.",
    "769 - Banco Olé Bonsucesso S.A.",
    "774 - Banco CSF S.A.",
    "777 - Banco Citicard S.A.",
    "780 - Banco Intermedium S.A.",
    "782 - Banco Volkswagen S.A.",
    "789 - Banco Mercantil do Brasil S.A.",
    "790 - Banco Luso Brasileiro S.A.",
    "792 - Banco Bradescard S.A.",
    "793 - Banco Credit Agricole Brasil S.A.",
    "794 - Banco Bradesco Financiamentos S.A.",
    "795 - Banco Mariner S.A.",
    "796 - Banco BNP Paribas Brasil S.A.",
    "797 - Banco BankBoston S.A.",
    "798 - Banco Morada S.A.",
    "799 - Banco Original S.A.",
    "900 - Banco Cooperativo do Brasil S.A. (Bancoob)",
    "912 - Banco Agiplan S.A.",
    "945 - Banco Santander (Brasil) S.A.",
    "946 - Banco Modal S.A.",
    "947 - Banco Do Nordeste do Brasil S.A.",
    "948 - Banco BMG Consignado S.A.",
    "949 - Banco BMG S.A.",
    "960 - Banco Crefisa S.A.",
    "970 - Banco Genial S.A.",
    "971 - Banco Credialiança S.A.",
  ];

  const [form, setForm] = useState({
    nomeCampanha: "",
    cartaoRMC: false,
    bancosRMCSelecionados: [] as string[],
    cartaoRCC: false,
    bancosRCCSelecionados: [] as string[],
    formaPagamento: "",
    margemMin: "",
    margemMax: "",
    idadeMin: "",
    idadeMax: "",
    emprestimosMin: "",
    emprestimosMax: "",
    bancosPagamento: "todos",
    bancosPagamentoSelecionados: [] as string[],
    bancosContratados: "todos",
    bancosContratadosSelecionados: [] as string[],
    especieConsiderar: "",
    especieDesconsiderar: "",
    ufConsiderar: "",
    ufDesconsiderar: "",
  });

  const handleChange = (field: string, value: any) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const formatarMoeda = (valor: string) => {
    if (!valor) return "";
    const num = valor.replace(/\D/g, "");
    const formatted = (Number(num) / 100).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
    return formatted === "R$ 0,00" ? "" : formatted;
  };

  const moedaParaNumero = (valor: string) => {
    if (!valor) return "";
    return valor.replace(/[R$\s\.]/g, "").replace(",", ".");
  };

  const handleMargemChange = (
    field: "margemMin" | "margemMax",
    valor: string
  ) => {
    const numStr = moedaParaNumero(valor);
    if (isNaN(Number(numStr)) && numStr !== "") return;
    handleChange(field, numStr);
  };

  const handleSave = async () => {
    if (!form.nomeCampanha.trim()) {
      alert("Por favor, informe o nome da campanha.");
      return;
    }

    try {
      const response = await fetch(
        "http://localhost:8000/salvar_filtros_campanha",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(form),
        }
      );

      if (response.ok) {
        alert("Campanha criada com sucesso!");
        // Aqui pode limpar o formulário ou outro feedback
      } else {
        const error = await response.json();
        alert("Erro ao criar campanha: " + (error.erro || "Erro desconhecido"));
      }
    } catch (err) {
      alert("Erro ao conectar com o servidor.");
      console.error(err);
    }
  };

  const renderListaBancos = (
    selecionados: string[],
    onChange: (val: string, checked: boolean) => void
  ) => (
    <div className="mt-2 grid grid-cols-2 gap-2 max-h-48 overflow-auto border p-2 rounded-md">
      {bancosINSS.map((banco) => (
        <div key={banco} className="flex items-center space-x-2">
          <Checkbox
            checked={selecionados.includes(banco)}
            onCheckedChange={(checked) => onChange(banco, !!checked)}
          />
          <span>{banco}</span>
        </div>
      ))}
    </div>
  );

  useEffect(() => {
    if (!loading && !authenticated) {
      router.push("/login");
    }
  }, [loading, authenticated, router]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-[#0F172A] to-[#1E3A8A]">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
      </div>
    );
  }

  if (!authenticated) {
    return null;
  }

  return (
    <div className="container mx-auto p-6">
      <Card className="max-w-5xl mx-auto shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl font-bold">Criar Campanha</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <Label>Nome da Campanha</Label>
            <Input
              value={form.nomeCampanha}
              onChange={(e) => handleChange("nomeCampanha", e.target.value)}
              placeholder="Digite um nome para a campanha"
            />
          </div>

          <div>
            <div className="flex items-center space-x-2">
              <Switch
                checked={form.cartaoRMC}
                onCheckedChange={(val) => handleChange("cartaoRMC", val)}
              />
              <Label>Cartão RMC</Label>
            </div>
            {form.cartaoRMC && (
              <>
                <Label className="mt-2">Bancos Cartão RMC</Label>
                <Select
                  value={
                    form.bancosRMCSelecionados.length === bancosINSS.length
                      ? "todos"
                      : "especificos"
                  }
                  onValueChange={(val) => {
                    if (val === "todos") {
                      handleChange("bancosRMCSelecionados", [...bancosINSS]);
                    } else {
                      handleChange("bancosRMCSelecionados", []);
                    }
                  }}
                >
                  <SelectTrigger className="max-w-xs">
                    <SelectValue
                      placeholder={
                        form.bancosRMCSelecionados.length === bancosINSS.length
                          ? "Todos"
                          : "Escolher específicos"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos</SelectItem>
                    <SelectItem value="especificos">Escolher específicos</SelectItem>
                  </SelectContent>
                </Select>
                {form.bancosRMCSelecionados.length !== bancosINSS.length &&
                  renderListaBancos(form.bancosRMCSelecionados, (banco, checked) => {
                    let novos = [...form.bancosRMCSelecionados];
                    if (checked) {
                      novos.push(banco);
                    } else {
                      novos = novos.filter((b) => b !== banco);
                    }
                    handleChange("bancosRMCSelecionados", novos);
                  })}
              </>
            )}
          </div>

          <div>
            <div className="flex items-center space-x-2">
              <Switch
                checked={form.cartaoRCC}
                onCheckedChange={(val) => handleChange("cartaoRCC", val)}
              />
              <Label>Cartão RCC</Label>
            </div>
            {form.cartaoRCC && (
              <>
                <Label className="mt-2">Bancos Cartão RCC</Label>
                <Select
                  value={
                    form.bancosRCCSelecionados.length === bancosINSS.length
                      ? "todos"
                      : "especificos"
                  }
                  onValueChange={(val) => {
                    if (val === "todos") {
                      handleChange("bancosRCCSelecionados", [...bancosINSS]);
                    } else {
                      handleChange("bancosRCCSelecionados", []);
                    }
                  }}
                >
                  <SelectTrigger className="max-w-xs">
                    <SelectValue
                      placeholder={
                        form.bancosRCCSelecionados.length === bancosINSS.length
                          ? "Todos"
                          : "Escolher específicos"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos</SelectItem>
                    <SelectItem value="especificos">Escolher específicos</SelectItem>
                  </SelectContent>
                </Select>
                {form.bancosRCCSelecionados.length !== bancosINSS.length &&
                  renderListaBancos(form.bancosRCCSelecionados, (banco, checked) => {
                    let novos = [...form.bancosRCCSelecionados];
                    if (checked) {
                      novos.push(banco);
                    } else {
                      novos = novos.filter((b) => b !== banco);
                    }
                    handleChange("bancosRCCSelecionados", novos);
                  })}
              </>
            )}
          </div>

          <div>
            <Label>Forma de Pagamento</Label>
            <Select
              value={form.formaPagamento}
              onValueChange={(val) => handleChange("formaPagamento", val)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cartao">Cartão Magnético</SelectItem>
                <SelectItem value="conta">Conta Corrente</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-4">
            <div className="flex-1">
              <Label>Margem Mínima</Label>
              <Input
                placeholder="R$ 0,00"
                value={formatarMoeda(form.margemMin)}
                onChange={(e) => handleMargemChange("margemMin", e.target.value)}
              />
            </div>
            <div className="flex-1">
              <Label>Margem Máxima</Label>
              <Input
                placeholder="R$ 0,00"
                value={formatarMoeda(form.margemMax)}
                onChange={(e) => handleMargemChange("margemMax", e.target.value)}
              />
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex-1">
              <Label>Idade Mínima</Label>
              <Input
                type="number"
                placeholder="18"
                value={form.idadeMin}
                onChange={(e) => handleChange("idadeMin", e.target.value)}
              />
            </div>
            <div className="flex-1">
              <Label>Idade Máxima</Label>
              <Input
                type="number"
                placeholder="99"
                value={form.idadeMax}
                onChange={(e) => handleChange("idadeMax", e.target.value)}
              />
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex-1">
              <Label>Empréstimos Mínimos</Label>
              <Input
                type="number"
                placeholder="0"
                value={form.emprestimosMin}
                onChange={(e) => handleChange("emprestimosMin", e.target.value)}
              />
            </div>
            <div className="flex-1">
              <Label>Empréstimos Máximos</Label>
              <Input
                type="number"
                placeholder="99"
                value={form.emprestimosMax}
                onChange={(e) => handleChange("emprestimosMax", e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label>Bancos para Pagamento</Label>
            <Select
              value={form.bancosPagamento}
              onValueChange={(val) => {
                handleChange("bancosPagamento", val);
                if (val === "todos") {
                  handleChange("bancosPagamentoSelecionados", [...bancosINSS]);
                } else {
                  handleChange("bancosPagamentoSelecionados", []);
                }
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="especificos">Escolher específicos</SelectItem>
              </SelectContent>
            </Select>
            {form.bancosPagamento === "especificos" &&
              renderListaBancos(form.bancosPagamentoSelecionados, (banco, checked) => {
                let novos = [...form.bancosPagamentoSelecionados];
                if (checked) {
                  novos.push(banco);
                } else {
                  novos = novos.filter((b) => b !== banco);
                }
                handleChange("bancosPagamentoSelecionados", novos);
              })}
          </div>

          <div>
            <Label>Bancos Contratados</Label>
            <Select
              value={form.bancosContratados}
              onValueChange={(val) => {
                handleChange("bancosContratados", val);
                if (val === "todos") {
                  handleChange("bancosContratadosSelecionados", [...bancosINSS]);
                } else {
                  handleChange("bancosContratadosSelecionados", []);
                }
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="especificos">Escolher específicos</SelectItem>
              </SelectContent>
            </Select>
            {form.bancosContratados === "especificos" &&
              renderListaBancos(form.bancosContratadosSelecionados, (banco, checked) => {
                let novos = [...form.bancosContratadosSelecionados];
                if (checked) {
                  novos.push(banco);
                } else {
                  novos = novos.filter((b) => b !== banco);
                }
                handleChange("bancosContratadosSelecionados", novos);
              })}
          </div>

          <div>
            <Label>Espécies a Considerar</Label>
            <Input
              placeholder="Digite espécies, separadas por vírgula"
              value={form.especieConsiderar}
              onChange={(e) => handleChange("especieConsiderar", e.target.value)}
            />
          </div>

          <div>
            <Label>Espécies a Desconsiderar</Label>
            <Input
              placeholder="Digite espécies, separadas por vírgula"
              value={form.especieDesconsiderar}
              onChange={(e) => handleChange("especieDesconsiderar", e.target.value)}
            />
          </div>

          <div>
            <Label>UF a Considerar</Label>
            <Input
              placeholder="Digite UFs, separadas por vírgula"
              value={form.ufConsiderar}
              onChange={(e) => handleChange("ufConsiderar", e.target.value)}
            />
          </div>

          <div>
            <Label>UF a Desconsiderar</Label>
            <Input
              placeholder="Digite UFs, separadas por vírgula"
              value={form.ufDesconsiderar}
              onChange={(e) => handleChange("ufDesconsiderar", e.target.value)}
            />
          </div>
        </CardContent>
        <CardFooter>
          <Button onClick={handleSave} className="w-full" variant="default">
            Criar Campanha
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
