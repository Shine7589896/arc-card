"use client";
import { useEffect, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther, formatEther, keccak256, toBytes } from "viem";
import { ConnectButton } from "./ConnectButton";

const ADDR = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x0") as `0x${string}`;
const ABI = [
  { name: "create", type: "function", stateMutability: "payable", inputs: [{ name: "codeHash", type: "bytes32" }, { name: "design", type: "string" }], outputs: [] },
  { name: "redeem", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }, { name: "code", type: "string" }], outputs: [] },
  { name: "getCard", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "creator", type: "address" }, { name: "amount", type: "uint256" }, { name: "codeHash", type: "bytes32" }, { name: "design", type: "string" }, { name: "redeemed", type: "bool" }, { name: "redeemer", type: "address" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "totalCards", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;
const DESIGNS: Record<string,string> = { Birthday: "🎂", Thanks: "🙏", Holiday: "🎄", Love: "💝", Congrats: "🎉" };

export default function App() {
  const { address, isConnected } = useAccount();
  const [tab, setTab] = useState<"create"|"redeem">("create");
  const [form, setForm] = useState({ amount: "10", code: "", design: "Birthday" });
  const [redeemId, setRedeemId] = useState("0");
  const [redeemCode, setRedeemCode] = useState("");
  const { data: total, refetch: rTotal } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalCards" });
  const { data: card, refetch: rCard } = useReadContract({ address: ADDR, abi: ABI, functionName: "getCard", args: [BigInt(redeemId||"0")] });
  const { writeContract, data: txHash, isPending, reset } = useWriteContract();
  const { isSuccess, isLoading: isConfirming } = useWaitForTransactionReceipt({ hash: txHash, query: { enabled: !!txHash } });
  useEffect(() => { if(!isSuccess) return; rTotal(); rCard(); reset(); }, [isSuccess]); // eslint-disable-line
  const busy = isPending || isConfirming;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3"><span className="text-2xl">🎁</span><span className="font-bold text-lg">Arc Card</span><span className="text-xs bg-pink-500/20 text-pink-400 border border-pink-500/30 px-2 py-0.5 rounded-full">{total?.toString() ?? "0"} cards</span></div>
        <ConnectButton />
      </header>
      <main className="flex-1 max-w-md mx-auto w-full px-4 py-8 space-y-6">
        <div className="text-center"><h1 className="text-4xl font-extrabold bg-gradient-to-br from-pink-400 to-rose-500 bg-clip-text text-transparent">Gift Cards 🎁</h1><p className="text-gray-400 text-sm mt-1">Send USDC gift cards with a secret code</p></div>
        {busy && <div className="text-center text-sm text-pink-400 bg-pink-500/10 border border-pink-500/20 rounded-xl py-3 animate-pulse">{isPending ? "Confirm in wallet..." : "Processing..."}</div>}
        <div className="flex gap-2">{(["create","redeem"] as const).map(t => <button key={t} onClick={() => setTab(t)} className={`flex-1 py-2 rounded-xl text-sm font-semibold capitalize transition-all ${tab===t?"bg-pink-500 text-white":"bg-gray-800 text-gray-400 hover:bg-gray-700"}`}>{t}</button>)}</div>
        {tab === "create" && <div className="space-y-4">
          <div className={`rounded-2xl p-8 text-center bg-gradient-to-br from-pink-500/20 to-rose-500/20 border border-pink-500/30`}><div className="text-6xl mb-2">{DESIGNS[form.design]}</div><div className="text-2xl font-black text-pink-300">{form.amount} USDC</div></div>
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
            <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Design</label><div className="flex flex-wrap gap-2">{Object.keys(DESIGNS).map(d=><button key={d} onClick={()=>setForm(f=>({...f,design:d}))} className={`px-3 py-1.5 rounded-lg text-sm border transition-all ${form.design===d?"bg-pink-500 border-pink-500 text-white":"bg-gray-800 border-gray-700 text-gray-400"}`}>{DESIGNS[d]} {d}</button>)}</div></div>
            <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Amount (USDC)</label><input value={form.amount} onChange={e=>setForm(f=>({...f,amount:e.target.value}))} type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-pink-500" /></div>
            <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Secret Code</label><input value={form.code} onChange={e=>setForm(f=>({...f,code:e.target.value}))} placeholder="Give this to recipient" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-pink-500" /></div>
            <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"create",args:[keccak256(toBytes(form.code)),form.design],value:parseEther(form.amount||"0")})} disabled={!isConnected||busy||!form.code} className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white hover:opacity-90 disabled:opacity-40">{busy?"Creating...":"Create Gift Card 🎁"}</button>
            <p className="text-xs text-gray-600 text-center">Share the card ID + secret code with the recipient.</p>
          </div>
        </div>}
        {tab === "redeem" && <div className="space-y-4">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
            <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Card ID</label><input value={redeemId} onChange={e=>setRedeemId(e.target.value)} type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-pink-500" /></div>
            {card && <div className={`rounded-xl p-6 text-center ${card.redeemed?"bg-gray-800 opacity-60":"bg-gradient-to-br from-pink-500/20 to-rose-500/20 border border-pink-500/30"}`}><div className="text-5xl mb-1">{DESIGNS[card.design]||"🎁"}</div><div className="text-xl font-black text-pink-300">{formatEther(card.amount)} USDC</div><div className="text-xs text-gray-500 mt-1">{card.redeemed?"Already redeemed":"Ready to redeem"}</div></div>}
            <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Secret Code</label><input value={redeemCode} onChange={e=>setRedeemCode(e.target.value)} placeholder="Enter the code" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-pink-500" /></div>
            <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"redeem",args:[BigInt(redeemId),redeemCode]})} disabled={!isConnected||busy||!redeemCode||card?.redeemed} className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white hover:opacity-90 disabled:opacity-40">{busy?"Redeeming...":"Redeem 🎁"}</button>
          </div>
        </div>}
      </main>
      <footer className="border-t border-gray-800 py-4 text-center text-gray-600 text-xs">Built on <a href="https://arc.network" target="_blank" rel="noopener noreferrer" className="text-pink-400 hover:underline">Arc Network</a></footer>
    </div>
  );
}
