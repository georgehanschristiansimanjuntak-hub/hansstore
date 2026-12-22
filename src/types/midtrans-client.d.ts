
declare module "midtrans-client" {
  interface SnapOptions {
    isProduction: boolean;
    serverKey: string;
    clientKey: string;
  }

  interface TransactionParameter {
    transaction_details: {
      order_id: string;
      gross_amount: number;
    };
    customer_details?: {
      email?: string;
    };
    credit_card?: {
      secure: boolean;
    };
  }

  interface TransactionResponse {
    token: string;
    redirect_url: string;
  }

  class Snap {
    constructor(options: SnapOptions);

    createTransaction(
      parameter: TransactionParameter
    ): Promise<TransactionResponse>;
  }

  const Midtrans: {
    Snap: typeof Snap;
  };

  export default Midtrans;
}
