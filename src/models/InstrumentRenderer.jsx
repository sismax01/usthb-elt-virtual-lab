import React from 'react';

import SourceACTriphaseREO from './SourceACTriphaseREO.jsx';
import SourceACMonophaseMCP from './SourceACMonophaseMCP.jsx';
import VariacLanglois from './VariacLanglois.jsx';
import AlimDCVariable from './AlimDCVariable.jsx';
import AmmeterMCP301 from './AmmeterMCP301.jsx';
import VoltmeterGanzPDV from './VoltmeterGanzPDV.jsx';
import WattmeterGanzHEWa from './WattmeterGanzHEWa.jsx';
import WattmeterMCP304 from './WattmeterMCP304.jsx';
import Rheostat100Ohm from './Rheostat100Ohm.jsx';
import RheostatBoitierBlanc from './RheostatBoitierBlanc.jsx';
import Condensateur8uF from './Condensateur8uF.jsx';
import BobinePhywe3600 from './BobinePhywe3600.jsx';
import BobinePhywe1200 from './BobinePhywe1200.jsx';
import BobineNoyauFer from './BobineNoyauFer.jsx';
import TransformateurMono from './TransformateurMono.jsx';
import OscilloscopeLab from './OscilloscopeLab.jsx';
import CircuitMagnetiqueTP2 from './CircuitMagnetiqueTP2.jsx';

/**
 * Dynamic 3D instrument renderer mapping any catalog type (all 17 USTHB models)
 * to its React Three Fiber component, feeding per-instance live needle deflections
 * and live generator voltage / power / current states!
 */
export default function InstrumentRenderer({
  instanceId,
  interactionMode = 'wire',
  selectedTerminal,
  onSelectTerminal,
  onHoverTerminal,
  showLabels,
  variacVoltage = 50,
  maxVoltage = 250,
  variacPowerOn = true,
  onToggleVariacPower,
  rheostatOhms = 100,
  simulation,
  oscMode = 'xy',
  onZoomInstrument,
}) {
  const baseType = instanceId.split('#')[0];
  const needleVal = simulation?.needles?.[instanceId] ?? 0;
  const activeCalibre = simulation?.meterStatuses?.[instanceId]?.calibre;
  const liveCurrent = simulation?.I ?? 0;
  const breakerTripped = Boolean(simulation?.breakerTripped);
  const isMoveMode = interactionMode === 'move';
  const safeTogglePower = isMoveMode ? undefined : onToggleVariacPower;
  const safeZoomInstrument = isMoveMode ? undefined : onZoomInstrument;

  const commonProps = {
    instrumentId: instanceId,
    selectedTerminal,
    onSelectTerminal,
    onHoverTerminal,
    showLabels,
  };

  switch (baseType) {
    case 'source_ac_triphase':
      return (
        <SourceACTriphaseREO
          {...commonProps}
          voltage={variacVoltage}
          maxVoltage={maxVoltage}
          current={liveCurrent}
          powerOn={variacPowerOn}
          onTogglePower={safeTogglePower}
        />
      );
    case 'source_ac_monophase':
      return (
        <SourceACMonophaseMCP
          {...commonProps}
          voltage={variacVoltage}
          powerOn={variacPowerOn}
          onTogglePower={safeTogglePower}
        />
      );
    case 'variac':
      return (
        <VariacLanglois
          {...commonProps}
          voltage={variacVoltage}
          powerOn={variacPowerOn}
          onTogglePower={safeTogglePower}
        />
      );
    case 'alim_dc_variable':
      return (
        <AlimDCVariable
          {...commonProps}
          voltage={variacVoltage}
          maxVoltage={maxVoltage}
          current={liveCurrent}
          powerOn={variacPowerOn}
          overloaded={breakerTripped}
          onTogglePower={safeTogglePower}
        />
      );
    case 'ammeter':
      return <AmmeterMCP301 {...commonProps} needleValue={needleVal} calibre={activeCalibre} onZoomInstrument={safeZoomInstrument} />;
    case 'voltmeter':
      return <VoltmeterGanzPDV {...commonProps} needleValue={needleVal} calibre={activeCalibre} onZoomInstrument={safeZoomInstrument} />;
    case 'wattmeter_ganz':
      return <WattmeterGanzHEWa {...commonProps} needleValue={needleVal} calibre={activeCalibre} onZoomInstrument={safeZoomInstrument} />;
    case 'wattmeter':
      return <WattmeterMCP304 {...commonProps} needleValue={needleVal} calibre={activeCalibre} onZoomInstrument={safeZoomInstrument} />;
    case 'rheostat':
      return (
        <Rheostat100Ohm
          {...commonProps}
          resistance={rheostatOhms}
          overloaded={Boolean(simulation?.overloads?.rheostat)}
        />
      );
    case 'rheostat_blanc':
      return <RheostatBoitierBlanc {...commonProps} resistance={rheostatOhms} />;
    case 'condensateur_8uf':
      return <Condensateur8uF {...commonProps} />;
    case 'bobine_3600':
      return <BobinePhywe3600 {...commonProps} />;
    case 'bobine_1200':
      return <BobinePhywe1200 {...commonProps} />;
    case 'bobine_noyau_fer':
      return <BobineNoyauFer {...commonProps} />;
    case 'transformateur_mono':
      return <TransformateurMono {...commonProps} />;
    case 'oscilloscope':
      return <OscilloscopeLab {...commonProps} hysteresisActive={Boolean(simulation?.oscilloscopeData?.active)} oscilloscopeData={simulation?.oscilloscopeData} oscMode={oscMode} />;
    case 'circuit_magnetique':
      return <CircuitMagnetiqueTP2 {...commonProps} />;
    default:
      return null;
  }
}
