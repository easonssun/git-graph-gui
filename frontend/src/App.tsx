import { useCallback, useEffect, useState } from 'react';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import './App.css';
import { layoutCommitGraph, type CommitNodeData } from './layoutGraph';
import { LoadGraph, PickRepository } from '../wailsjs/go/main/App';

type Commit = {
  hash: string;
  shortHash: string;
  parents: string[];
  subject: string;
  author: string;
  date: string;
  refNames: string[];
};

function buildFlowFromCommits(commits: Commit[]): {
  nodes: Node<CommitNodeData>[];
  edges: Edge[];
} {
  const nodes: Node<CommitNodeData>[] = commits.map((c) => ({
    id: c.hash,
    type: 'commit',
    data: {
      shortHash: c.shortHash,
      subject: c.subject,
      author: c.author,
      date: c.date,
      refNames: c.refNames ?? [],
    },
    position: { x: 0, y: 0 },
  }));

  const edgeSet = new Set<string>();
  const edges: Edge[] = [];
  for (const c of commits) {
    for (const p of c.parents) {
      const id = `${c.hash}->${p}`;
      if (edgeSet.has(id)) continue;
      edgeSet.add(id);
      edges.push({
        id,
        source: c.hash,
        target: p,
        animated: false,
        style: { stroke: '#7c8aa0', strokeWidth: 1.5 },
      });
    }
  }

  return layoutCommitGraph(nodes, edges);
}

function CommitNode({ data }: NodeProps<Node<CommitNodeData>>) {
  return (
    <div className="commit-node">
      <div className="commit-node__row">
        <span className="commit-node__hash">{data.shortHash}</span>
        {data.refNames?.length ? (
          <span className="commit-node__refs">
            {data.refNames.map((r: string) => (
              <span key={r} className="commit-node__ref">
                {r}
              </span>
            ))}
          </span>
        ) : null}
      </div>
      <div className="commit-node__subject" title={data.subject}>
        {data.subject}
      </div>
      <div className="commit-node__meta">
        {data.author} · {data.date}
      </div>
    </div>
  );
}

const nodeTypes = { commit: CommitNode };

function GraphPane({
  commits,
  onSelect,
}: {
  commits: Commit[];
  onSelect: (c: Commit | null) => void;
}) {
  const [nodes, setNodes, onNodesChange] = useNodesState<
    Node<CommitNodeData>
  >([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  useEffect(() => {
    const { nodes: n, edges: e } = buildFlowFromCommits(commits);
    setNodes(n);
    setEdges(e);
  }, [commits, setEdges, setNodes]);

  const onNodeClick = useCallback(
    (_: unknown, node: Node) => {
      const c = commits.find((x) => x.hash === node.id);
      onSelect(c ?? null);
    },
    [commits, onSelect],
  );

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      nodeTypes={nodeTypes}
      onNodeClick={onNodeClick}
      fitView
      minZoom={0.05}
      maxZoom={1.5}
      proOptions={{ hideAttribution: true }}
    >
      <Background gap={16} color="#2a3344" />
      <Controls showInteractive={false} />
      <MiniMap
        nodeStrokeWidth={2}
        zoomable
        pannable
        maskColor="rgba(15, 20, 30, 0.85)"
      />
    </ReactFlow>
  );
}

export default function App() {
  const [repoPath, setRepoPath] = useState('');
  const [commits, setCommits] = useState<Commit[]>([]);
  const [detail, setDetail] = useState<Commit | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async (path: string) => {
    if (!path.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const rows = await LoadGraph(path.trim());
      setCommits(rows as Commit[]);
      setDetail(null);
    } catch (e) {
      setCommits([]);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  const onPick = useCallback(async () => {
    setError(null);
    try {
      const picked = await PickRepository();
      if (!picked) return;
      setRepoPath(picked);
      await refresh(picked);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [refresh]);

  return (
    <div className="shell">
      <header className="toolbar">
        <div className="toolbar__brand">Git Graph</div>
        <button type="button" className="btn primary" onClick={onPick}>
          打开仓库…
        </button>
        <input
          className="input path"
          placeholder="或粘贴仓库根目录路径"
          value={repoPath}
          onChange={(e) => setRepoPath(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void refresh(repoPath);
          }}
        />
        <button
          type="button"
          className="btn"
          disabled={!repoPath.trim() || loading}
          onClick={() => void refresh(repoPath)}
        >
          {loading ? '加载中…' : '刷新'}
        </button>
        <span className="toolbar__hint">
          最多约 600 条提交，拓扑序（新提交在上方流向）
        </span>
      </header>

      {error ? <div className="banner error">{error}</div> : null}

      <main className="main">
        <div className="canvas-wrap">
          {commits.length ? (
            <ReactFlowProvider>
              <GraphPane commits={commits} onSelect={setDetail} />
            </ReactFlowProvider>
          ) : (
            <div className="empty">
              <p>选择本地 Git 仓库以查看提交图。</p>
              <p className="muted">依赖本机已安装的 git 命令。</p>
            </div>
          )}
        </div>
        <aside className="side">
          <div className="side__title">提交详情</div>
          {detail ? (
            <dl className="detail">
              <dt>Hash</dt>
              <dd className="mono">{detail.hash}</dd>
              <dt>作者</dt>
              <dd>{detail.author}</dd>
              <dt>时间</dt>
              <dd>{detail.date}</dd>
              <dt>父提交</dt>
              <dd className="mono">
                {detail.parents.length ? detail.parents.join(', ') : '（根）'}
              </dd>
              <dt>说明</dt>
              <dd>{detail.subject}</dd>
            </dl>
          ) : (
            <p className="muted">点击图中节点查看详情。</p>
          )}
        </aside>
      </main>
    </div>
  );
}
