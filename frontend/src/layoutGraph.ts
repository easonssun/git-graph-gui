import dagre from 'dagre';
import type { Edge, Node } from '@xyflow/react';

const nodeWidth = 280;
const nodeHeight = 76;

export type CommitNodeData = {
  shortHash: string;
  subject: string;
  author: string;
  date: string;
  refNames: string[];
};

export function layoutCommitGraph(
  nodes: Node<CommitNodeData>[],
  edges: Edge[],
): { nodes: Node<CommitNodeData>[]; edges: Edge[] } {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({
    rankdir: 'TB',
    align: 'UL',
    nodesep: 28,
    ranksep: 18,
    marginx: 24,
    marginy: 24,
  });

  nodes.forEach((n) => {
    g.setNode(n.id, { width: nodeWidth, height: nodeHeight });
  });
  edges.forEach((e) => {
    g.setEdge(e.source, e.target);
  });

  dagre.layout(g);

  const laidOut = nodes.map((n) => {
    const pos = g.node(n.id);
    return {
      ...n,
      style: { ...(n.style as object), width: nodeWidth, height: nodeHeight },
      position: {
        x: pos.x - nodeWidth / 2,
        y: pos.y - nodeHeight / 2,
      },
    };
  });

  return { nodes: laidOut, edges };
}
