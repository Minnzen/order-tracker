import dayjs from 'dayjs';
import { BuilderFill, UserCommissionStats, CommissionReport } from '../types';

export class CommissionAnalyzer {
  analyze(
    builderCode: string,
    fills: BuilderFill[],
    startTime: number,
    endTime: number
  ): CommissionReport {
    const userStatsMap = new Map<string, UserCommissionStats>();

    for (const fill of fills) {
      const user = fill.user;
      
      if (!userStatsMap.has(user)) {
        userStatsMap.set(user, {
          address: user,
          trades: 0,
          volume: 0,
          fee: 0,
          builderFee: 0,
        });
      }

      const stats = userStatsMap.get(user)!;
      stats.trades += 1;
      stats.volume += fill.size * fill.price;
      stats.fee += fill.fee;
      stats.builderFee += fill.builderFee;
    }

    const users = Array.from(userStatsMap.values()).sort(
      (a, b) => b.volume - a.volume
    );

    const summary = {
      totalVolume: users.reduce((sum, u) => sum + u.volume, 0),
      totalFee: users.reduce((sum, u) => sum + u.fee, 0),
      totalBuilderFee: users.reduce((sum, u) => sum + u.builderFee, 0),
      totalTrades: fills.length,
      uniqueUsers: users.length,
    };

    return {
      builderCode,
      period: {
        start: dayjs(startTime).toISOString(),
        end: dayjs(endTime).toISOString(),
      },
      summary,
      users,
      generatedAt: dayjs().toISOString(),
    };
  }

  formatConsoleOutput(report: CommissionReport): string {
    const lines: string[] = [];

    lines.push('');
    lines.push('╔════════════════════════════════════════════════════════════╗');
    lines.push('║               Builder Fee Statistics Report                ║');
    lines.push('╚════════════════════════════════════════════════════════════╝');
    lines.push('');
    
    lines.push(`📊 Builder: ${report.builderCode}`);
    lines.push(`📅 Period: ${dayjs(report.period.start).format('YYYY-MM-DD HH:mm')} ~ ${dayjs(report.period.end).format('YYYY-MM-DD HH:mm')}`);
    lines.push('');
    
    lines.push('━━━━━━━━━━━━━━━━ Summary ━━━━━━━━━━━━━━━━');
    lines.push(`Total Volume:     $${this.formatNumber(report.summary.totalVolume)}`);
    lines.push(`Official Fee:     $${this.formatNumber(report.summary.totalFee)}`);
    lines.push(`Builder Fee:      $${this.formatNumber(report.summary.totalBuilderFee)} 🎁`);
    lines.push(`Total Trades:     ${report.summary.totalTrades}`);
    lines.push(`Unique Users:     ${report.summary.uniqueUsers}`);
    lines.push('');

    if (report.users.length > 0) {
      lines.push('━━━━━━━━━━━━━━━━ User Details ━━━━━━━━━━━━━━━━');
      lines.push('');

      const topUsers = report.users.slice(0, 10);
      
      for (let i = 0; i < topUsers.length; i++) {
        const user = topUsers[i];
        lines.push(`${i + 1}. ${this.shortenAddress(user.address)}`);
        lines.push(`   Trades:         ${user.trades}`);
        lines.push(`   Volume:         $${this.formatNumber(user.volume)}`);
        lines.push(`   Official Fee:   $${this.formatNumber(user.fee)}`);
        lines.push(`   Builder Fee:    $${this.formatNumber(user.builderFee)} 🎁`);
        lines.push('');
      }

      if (report.users.length > 10) {
        lines.push(`... ${report.users.length - 10} more users`);
        lines.push('');
      }
    }

    lines.push(`⏰ Generated: ${dayjs(report.generatedAt).format('YYYY-MM-DD HH:mm:ss')}`);
    lines.push('');

    return lines.join('\n');
  }

  exportCSV(report: CommissionReport): string {
    const lines: string[] = [];

    lines.push('User Address,Trades,Volume,Official Fee,Builder Fee');

    for (const user of report.users) {
      lines.push(
        `${user.address},${user.trades},${user.volume},${user.fee},${user.builderFee}`
      );
    }

    return lines.join('\n');
  }

  private formatNumber(num: number): string {
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  private shortenAddress(address: string): string {
    if (address.length <= 10) return address;
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }
}

