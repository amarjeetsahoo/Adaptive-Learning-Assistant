'use client';

import { useEffect, useRef } from 'react';
import cytoscape from 'cytoscape';
import { useStore, ConceptNode } from '@/store/useStore';

export default function KnowledgeGraphViz() {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<cytoscape.Core | null>(null);
  const knowledgeGraph = useStore(state => state.knowledgeGraph);

  useEffect(() => {
    if (!containerRef.current) return;

    // Convert Zustand store concepts into Cytoscape elements
    const elements: cytoscape.ElementDefinition[] = [];
    const nodes = Object.values(knowledgeGraph);

    // If graph is empty, add a placeholder node
    if (nodes.length === 0) {
      elements.push({
        data: { id: 'empty', label: 'Start Learning' }
      });
    }

    nodes.forEach(node => {
      // Determine color based on mastery status
      let bgColor = '#1e293b'; // default unknown
      let borderColor = '#334155';
      
      if (node.status === 'mastered') {
        bgColor = '#10b981'; // accent-green
        borderColor = '#059669';
      } else if (node.status === 'learning') {
        bgColor = '#8b5cf6'; // accent-purple
        borderColor = '#6d28d9';
      } else if (node.status === 'introduced') {
        bgColor = '#f59e0b'; // accent-amber
        borderColor = '#d97706';
      }

      elements.push({
        data: { 
          id: node.id, 
          label: node.name || node.id,
          bgColor,
          borderColor,
          mastery: node.masteryScore
        }
      });

      // Add edges for prerequisites
      if (node.prerequisites && node.prerequisites.length > 0) {
        node.prerequisites.forEach(prereq => {
          // Only add edge if prereq exists in the graph to avoid cytoscape errors
          if (knowledgeGraph[prereq]) {
            elements.push({
              data: {
                id: `${prereq}-${node.id}`,
                source: prereq,
                target: node.id
              }
            });
          }
        });
      }
    });

    if (!cyRef.current) {
      // Initialize cytoscape instance
      cyRef.current = cytoscape({
        container: containerRef.current,
        elements,
        style: [
          {
            selector: 'node',
            style: {
              'label': 'data(label)',
              'background-color': 'data(bgColor)',
              'border-width': 2,
              'border-color': 'data(borderColor)',
              'color': '#f8fafc',
              'text-valign': 'bottom',
              'text-halign': 'center',
              'text-margin-y': 6,
              'font-size': '10px',
              'font-family': 'Outfit, sans-serif',
              'text-background-color': 'rgba(18, 18, 26, 0.8)',
              'text-background-opacity': 1,
              'text-background-padding': '4px',
              'text-background-shape': 'roundrectangle',
              'width': 24,
              'height': 24,
              'transition-property': 'background-color, border-color, width, height',
              'transition-duration': 500
            }
          },
          {
            selector: 'node:selected',
            style: {
              'border-width': 4,
              'border-color': '#06b6d4', // cyan glow
              'width': 28,
              'height': 28
            }
          },
          {
            selector: 'edge',
            style: {
              'width': 2,
              'line-color': '#334155',
              'target-arrow-color': '#334155',
              'target-arrow-shape': 'triangle',
              'curve-style': 'bezier',
              'opacity': 0.6
            }
          }
        ],
        layout: {
          name: 'cose',
          padding: 20,
          animate: true,
          animationDuration: 500
        },
        userZoomingEnabled: true,
        userPanningEnabled: true,
        boxSelectionEnabled: false
      });

      // Add simple tooltip logic on tap
      cyRef.current.on('tap', 'node', function(evt){
        const node = evt.target;
        // In a real app, we might update a selectedNode state in Zustand
        // to show a detail panel. For now, we rely on the label.
        cyRef.current?.elements().removeClass('selected');
        node.addClass('selected');
      });

    } else {
      // Update existing instance
      cyRef.current.elements().remove();
      cyRef.current.add(elements);
      cyRef.current.layout({ name: 'cose', animate: true, animationDuration: 500 }).run();
    }

    return () => {
      // Don't destroy on every re-render, only on unmount
    };
  }, [knowledgeGraph]);

  return (
    <div className="w-full h-full relative rounded-xl overflow-hidden glass-panel">
      <div 
        ref={containerRef} 
        className="w-full h-full absolute inset-0 z-0" 
      />
      <div className="absolute top-2 left-2 z-10 pointer-events-none">
        <span className="text-[10px] uppercase tracking-widest text-gray-500 font-bold bg-black/50 px-2 py-1 rounded">Live Graph</span>
      </div>
    </div>
  );
}
